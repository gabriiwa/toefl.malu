import { env } from 'cloudflare:workers';
import { ensureDatabaseSchema, getPredictedScore, requestUser } from '@/lib/server/database';

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const [prediction, snapshots, accuracy] = await Promise.all([
    getPredictedScore(user.id),
    env.DB.prepare('SELECT source, taken_at, reading, listening, speaking, writing, total, confidence_low, confidence_high FROM score_snapshots WHERE user_id = ? ORDER BY taken_at ASC LIMIT 24').bind(user.id).all(),
    env.DB.prepare('SELECT task_type, COUNT(*) AS attempts, AVG(CASE WHEN is_correct = 1 THEN 1.0 WHEN is_correct = 0 THEN COALESCE(partial_credit, 0) END) AS accuracy FROM responses WHERE user_id = ? AND is_correct IS NOT NULL GROUP BY task_type ORDER BY attempts DESC').bind(user.id).all(),
  ]);
  return Response.json({ prediction, snapshots: snapshots.results, accuracy: accuracy.results });
}
