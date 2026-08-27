import { env } from 'cloudflare:workers';
import { ensureDatabaseSchema, requestUser } from '@/lib/server/database';

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const rows = await env.DB.prepare('SELECT id, section, skill, original_prompt, student_response, correct_response, explanation, mastery_status, created_at FROM mistake_notebook_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').bind(user.id).all();
  return Response.json({ mistakes: rows.results });
}
