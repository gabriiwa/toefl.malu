import { env } from 'cloudflare:workers';
import { consumeRateLimit, ensureDatabaseSchema, requestUser } from '@/lib/server/database';

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (!(await consumeRateLimit(user.id, 'account-export', 3, 3_600))) {
    return Response.json({ error: 'Export limit reached. Try again later.' }, { status: 429 });
  }
  const [settings, recordings, responses, mastery, snapshots, mistakes, consents] = await env.DB.batch([
    env.DB.prepare('SELECT key, value_json, created_at, updated_at FROM settings WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT id, mime_type, byte_size, duration_ms, created_at, deleted_at FROM audio_recordings WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT question_id, section, task_type, answer_json, is_correct, partial_credit, time_spent_seconds, created_at FROM responses WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT section, skill, attempts, correct, rolling_accuracy, mastery, level, last_practiced_at FROM skill_mastery WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT source, taken_at, reading, listening, speaking, writing, total, confidence_low, confidence_high FROM score_snapshots WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT original_prompt, student_response, correct_response, explanation, section, skill, error_category, mastery_status, created_at FROM mistake_notebook_entries WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT consent_type, granted, policy_version, recorded_at, withdrawn_at FROM consent_records WHERE user_id = ?').bind(user.id),
  ]);
  return Response.json({
    exportedAt: new Date().toISOString(),
    profile: { email: user.email },
    settings: settings.results,
    recordings: recordings.results,
    responses: responses.results,
    skillMastery: mastery.results,
    scoreHistory: snapshots.results,
    mistakes: mistakes.results,
    consents: consents.results,
  });
}

export async function DELETE(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (!(await consumeRateLimit(user.id, 'account-delete', 2, 3_600))) {
    return Response.json({ error: 'Deletion limit reached. Try again later.' }, { status: 429 });
  }

  const recordings = await env.DB.prepare('SELECT object_key FROM audio_recordings WHERE user_id = ?')
    .bind(user.id).all<{ object_key: string }>();
  await Promise.all(recordings.results.map((row) => env.FILES.delete(row.object_key)));

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.id));
  const hash = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const now = new Date().toISOString();
  await env.DB.prepare('PRAGMA foreign_keys = ON').run();
  await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
  await env.DB.prepare('DELETE FROM rate_limits WHERE key LIKE ?').bind(`%:${user.id}`).run();

  const tables = [
    'student_profiles', 'study_goals', 'study_plans', 'lesson_progress', 'student_responses',
    'settings', 'audio_recordings', 'responses', 'skill_mastery', 'score_snapshots',
    'mistake_notebook_entries', 'consent_records', 'test_attempts', 'ai_evaluations',
    'vocabulary_reviews', 'tutor_conversations', 'study_sessions',
  ];
  for (const table of tables) {
    const remaining = await env.DB.prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE user_id = ?`)
      .bind(user.id).first<{ count: number }>();
    if (Number(remaining?.count ?? 0) !== 0) {
      return Response.json({ error: 'Account deletion could not be verified.' }, { status: 500 });
    }
  }

  await env.DB.prepare('INSERT INTO deletion_records (id, user_id_hash, scope, requested_at, completed_at, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), hash, 'account-and-audio', now, now, 'completed', now, now).run();
  return Response.json({ ok: true, deletedAt: now });
}
