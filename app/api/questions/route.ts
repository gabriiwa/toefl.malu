import { env } from 'cloudflare:workers';
import { questionBank, publicQuestion } from '@/content';
import { diagnostic2026, selectBlueprintPool, testBlueprints } from '@/config/test-blueprints';
import { selectAdaptiveQuestion } from '@/lib/adaptive';
import { validateQuestionBank } from '@/lib/content-validator';
import { ensureDatabaseSchema, requestUser } from '@/lib/server/database';
import { selectRotatingItem } from '@/lib/rotation';

const contentErrors = validateQuestionBank(questionBank).filter((issue) => issue.severity === 'error');

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (contentErrors.length) return Response.json({ error: 'The content bank failed validation.' }, { status: 500 });
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') ?? 'practice';
  const requestedTaskType = url.searchParams.get('taskType');

  if (mode === 'diagnostic') {
    const selected = selectBlueprintPool(diagnostic2026, questionBank);
    return Response.json({ blueprint: { id: diagnostic2026.id, name: diagnostic2026.name, sections: diagnostic2026.sections }, questions: selected.map(publicQuestion) });
  }

  if (mode === 'test') {
    const attemptId = url.searchParams.get('attemptId');
    if (!attemptId) return Response.json({ error: 'Attempt id required.' }, { status: 400 });
    const attempt = await env.DB.prepare('SELECT blueprint_id, status, expires_at, runtime_state FROM test_attempts WHERE id = ? AND user_id = ?')
      .bind(attemptId, user.id).first<{ blueprint_id: string; status: string; expires_at: string; runtime_state: string }>();
    if (!attempt) return Response.json({ error: 'Test attempt not found.' }, { status: 404 });
    if (attempt.status !== 'in-progress' || attempt.expires_at <= new Date().toISOString()) return Response.json({ error: 'The test deadline has passed.' }, { status: 409 });
    const blueprint = testBlueprints.find((item) => item.id === attempt.blueprint_id);
    if (!blueprint) return Response.json({ error: 'Test blueprint not found.' }, { status: 404 });
    const pool = selectBlueprintPool(blueprint, questionBank);
    const runtime = JSON.parse(attempt.runtime_state || '{}') as { questionIndex?: number };
    const index = Math.max(0, Math.min(Number(runtime.questionIndex ?? 0), Math.max(0, pool.length - 1)));
    return Response.json({ question: pool[index] ? publicQuestion(pool[index]) : null, index, total: pool.length, blueprintId: blueprint.id });
  }

  if (requestedTaskType) {
    const rotatingTaskTypes = new Set(['Write an Email', 'Listen and Repeat']);
    if (!rotatingTaskTypes.has(requestedTaskType)) return Response.json({ error: 'Unsupported rotating task type.' }, { status: 400 });
    const candidates = questionBank.filter((item) => item.taskType === requestedTaskType);
    const seenRows = await env.DB.prepare('SELECT question_id, COUNT(*) AS attempts, MAX(created_at) AS last_seen_at FROM responses WHERE user_id = ? GROUP BY question_id')
      .bind(user.id).all<{ question_id: string; attempts: number; last_seen_at: string }>();
    const history = Object.fromEntries(seenRows.results.map((row) => [row.question_id, { attempts: Number(row.attempts), lastSeenAt: row.last_seen_at }]));
    const question = selectRotatingItem(candidates, history);
    return Response.json({ question: question ? publicQuestion(question) : null });
  }

  const [masteryRows, seenRows] = await Promise.all([
    env.DB.prepare('SELECT skill, mastery FROM skill_mastery WHERE user_id = ?').bind(user.id).all<{ skill: string; mastery: number }>(),
    env.DB.prepare('SELECT question_id, MAX(created_at) AS last_seen_at, MAX(CASE WHEN is_correct = 0 THEN 1 ELSE 0 END) AS missed FROM responses WHERE user_id = ? GROUP BY question_id').bind(user.id).all<{ question_id: string; last_seen_at: string; missed: number }>(),
  ]);
  const mastery = Object.fromEntries(masteryRows.results.map((row) => [row.skill, Number(row.mastery)]));
  const seen = new Map(seenRows.results.map((row) => [row.question_id, row]));
  const objective = questionBank.filter((item) => item.options?.length === 4 && ['Reading', 'Listening'].includes(item.section));
  const selected = selectAdaptiveQuestion(objective.map((item) => ({
    id: item.id, difficulty: item.difficulty, skills: item.skills,
    lastSeenAt: seen.get(item.id)?.last_seen_at,
    previouslyMissed: Boolean(seen.get(item.id)?.missed),
  })), mastery);
  const question = questionBank.find((item) => item.id === selected?.id) ?? objective[0];
  return Response.json({ question: publicQuestion(question) });
}
