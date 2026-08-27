import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getQuestionById } from '@/content';
import { isActionAllowed } from '@/lib/simulation';
import { ensureDatabaseSchema, getPredictedScore, requestUser, upsertUser } from '@/lib/server/database';

const schema = z.object({
  questionId: z.string().min(1).max(100),
  answer: z.union([z.string().max(20_000), z.array(z.string().max(500)).max(40), z.record(z.string(), z.unknown())]),
  attemptId: z.string().uuid().nullable().optional(),
  timeSpentSeconds: z.number().int().min(0).max(7_200),
}).strict();

const normalized = (value: unknown) => typeof value === 'string' ? value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() : JSON.stringify(value);

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const attemptId = new URL(request.url).searchParams.get('attemptId');
  const query = attemptId
    ? env.DB.prepare('SELECT id, question_id, section, task_type, answer_json, is_correct, partial_credit, time_spent_seconds, created_at FROM responses WHERE user_id = ? AND attempt_id = ? ORDER BY created_at').bind(user.id, attemptId)
    : env.DB.prepare('SELECT id, question_id, section, task_type, answer_json, is_correct, partial_credit, time_spent_seconds, created_at FROM responses WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').bind(user.id);
  const rows = await query.all();
  return Response.json({ responses: rows.results });
}

export async function POST(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: 'Invalid response.', details: parsed.error.flatten() }, { status: 400 });
  const question = getQuestionById(parsed.data.questionId);
  if (!question) return Response.json({ error: 'Question not found.' }, { status: 404 });

  if (parsed.data.attemptId) {
    const attempt = await env.DB.prepare('SELECT mode, status, expires_at FROM test_attempts WHERE id = ? AND user_id = ?').bind(parsed.data.attemptId, user.id).first<{ mode:string; status:string; expires_at:string | null }>();
    if (!attempt) return Response.json({ error: 'Test attempt not found.' }, { status: 404 });
    if (attempt.status !== 'in-progress' || !attempt.expires_at || attempt.expires_at <= new Date().toISOString()) return Response.json({ error: 'The test deadline has passed.' }, { status: 409 });
    if (!isActionAllowed('submit', attempt.mode === 'strict')) return Response.json({ error: 'This action is not allowed in strict mode.' }, { status: 423 });
  }

  await upsertUser(user);
  const objective = Boolean(question.correctAnswer) && !['Listen and Repeat', 'Take an Interview', 'Write an Email', 'Academic Discussion'].includes(question.taskType);
  const isCorrect = objective ? normalized(parsed.data.answer) === normalized(question.correctAnswer) : null;
  const credit = isCorrect === null ? null : isCorrect ? 1 : 0;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO responses (id, user_id, question_id, section, task_type, attempt_id, answer_json, is_correct, partial_credit, time_spent_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, question.id, question.section, question.taskType, parsed.data.attemptId ?? null, JSON.stringify(parsed.data.answer), isCorrect === null ? null : isCorrect ? 1 : 0, credit, parsed.data.timeSpentSeconds, now).run();

  if (credit !== null) {
    for (const skill of question.skills) {
      const existing = await env.DB.prepare('SELECT id, attempts, correct, rolling_accuracy, mastery FROM skill_mastery WHERE user_id = ? AND section = ? AND skill = ?').bind(user.id, question.section, skill).first<{ id:string; attempts:number; correct:number; rolling_accuracy:number; mastery:number }>();
      const attempts = (existing?.attempts ?? 0) + 1;
      const correct = (existing?.correct ?? 0) + credit;
      const rolling = existing ? existing.rolling_accuracy * 0.75 + credit * 0.25 : credit;
      const mastery = Math.max(0, Math.min(1, rolling * 0.75 + Math.min(1, attempts / 12) * 0.25));
      const level = attempts < 2 ? 'emerging' : mastery >= 0.8 ? 'mastered' : mastery >= 0.55 ? 'developing' : 'learning';
      await env.DB.prepare(`INSERT INTO skill_mastery (id, user_id, section, skill, attempts, correct, rolling_accuracy, mastery, level, evidence_count, last_practiced_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, section, skill) DO UPDATE SET attempts = excluded.attempts, correct = excluded.correct, rolling_accuracy = excluded.rolling_accuracy, mastery = excluded.mastery, level = excluded.level, evidence_count = excluded.evidence_count, last_practiced_at = excluded.last_practiced_at, updated_at = excluded.updated_at`)
        .bind(existing?.id ?? crypto.randomUUID(), user.id, question.section, skill, attempts, correct, rolling, mastery, level, attempts, now, now, now).run();
    }
  }

  if (isCorrect === false) {
    const studentAnswer = typeof parsed.data.answer === 'string' ? parsed.data.answer : JSON.stringify(parsed.data.answer);
    await env.DB.prepare(`INSERT INTO mistake_notebook_entries (id, user_id, question_id, original_prompt, student_response, correct_response, explanation, section, skill, error_category, mastery_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'learning', ?, ?)`)
      .bind(crypto.randomUUID(), user.id, null, question.prompt, studentAnswer, question.correctAnswer ?? '', question.explanation, question.section, question.skills[0] ?? 'general', 'incorrect-answer', now, now).run();
  }

  return Response.json({ id, isCorrect, explanation: question.explanation, distractorExplanation: typeof parsed.data.answer === 'string' ? question.distractorExplanations?.[parsed.data.answer] : undefined, prediction: await getPredictedScore(user.id) }, { status: 201 });
}
