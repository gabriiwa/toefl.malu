import { env } from 'cloudflare:workers';
import { predictedSections, sectionConfidence, totalConfidence, totalScore, type ScoreEvidence } from '@/lib/scoring';
import { secondsUntilNextUtcDay } from '@/lib/rate-limit';
import { ensureSchema } from '@/lib/server/schema';

export function ensureDatabaseSchema(): Promise<void> {
  return ensureSchema(env.DB);
}

export type AuthenticatedUser = { id: string; email: string };
export type SavedStudyPlanRow = {
  id: string;
  start_date: string;
  end_date: string | null;
  plan_json: string;
  source: string;
  version: number;
  created_at: string;
};
export type PredictedScore = {
  sections: {
    reading: { score: number | null; confidence: [number, number] | null; evidenceCount: number };
    listening: { score: number | null; confidence: [number, number] | null; evidenceCount: number };
    speaking: { score: number | null; confidence: [number, number] | null; evidenceCount: number };
    writing: { score: number | null; confidence: [number, number] | null; evidenceCount: number };
  };
  total: number | null;
  confidence: [number, number] | null;
  drivers: Array<{ section: string; skill: string; mastery: number; attempts: number }>;
  evidenceCount: number;
};

function isTrustedSitesRequest(request: Request): boolean {
  const hostname = new URL(request.url).hostname.toLowerCase();
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true;
  return hostname.endsWith('.chatgpt.site') && Boolean(request.headers.get('cf-ray'));
}

/** Identity is trusted only behind the Sites edge or the local Sites plugin. */
export function requestUser(request: Request): AuthenticatedUser | null {
  if (!isTrustedSitesRequest(request)) return null;
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  if (!id || !email) return null;
  return { id, email };
}

export async function upsertUser(user: AuthenticatedUser) {
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, updated_at = excluded.updated_at')
    .bind(user.id, user.email, now, now).run();
}

export async function getLatestStudyPlan(userId: string): Promise<SavedStudyPlanRow | null> {
  return env.DB.prepare(`SELECT id, start_date, end_date, plan_json, source, version, created_at
    FROM study_plans WHERE user_id = ? ORDER BY start_date DESC, created_at DESC LIMIT 1`)
    .bind(userId).first<SavedStudyPlanRow>();
}

export async function consumeRateLimit(userId: string, scope: string, limit: number, windowSeconds = 60): Promise<boolean> {
  const key = `${scope}:${userId}`;
  const now = Math.floor(Date.now() / 1_000);
  let row = await env.DB.prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?').bind(key).first<{ count: number; reset_at: number }>();
  if (!row || row.reset_at <= now) {
    const reset = await env.DB.prepare(`INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at WHERE rate_limits.reset_at <= ?`)
      .bind(key, now + windowSeconds, now).run();
    if (Number(reset.meta.changes ?? 0) === 1) return true;
    row = await env.DB.prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?').bind(key).first<{ count: number; reset_at: number }>();
  }
  if (!row || row.count >= limit) return false;
  const result = await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ? AND count < ? AND reset_at > ?')
    .bind(key, limit, now).run();
  return Number(result.meta.changes ?? 0) === 1;
}

export function consumeDailyRateLimit(userId: string, scope: string, limit: number): Promise<boolean> {
  return consumeRateLimit(userId, `daily:${scope}`, limit, secondsUntilNextUtcDay());
}

export async function hasActiveStrictAttempt(userId: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT id FROM test_attempts WHERE user_id = ? AND mode = 'strict' AND status = 'in-progress' AND expires_at > ? LIMIT 1")
    .bind(userId, new Date().toISOString()).first();
  return Boolean(row);
}

export async function getPredictedScore(userId: string): Promise<PredictedScore | null> {
  const [responseRows, evaluationRows, masteryRows] = await env.DB.batch([
    env.DB.prepare(`SELECT lower(section) AS section,
      COUNT(CASE WHEN is_correct IS NOT NULL OR partial_credit IS NOT NULL THEN 1 END) AS attempts,
      COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1.0 WHEN is_correct = 0 THEN COALESCE(partial_credit, 0) ELSE COALESCE(partial_credit, 0) END), 0) AS correct
      FROM responses WHERE user_id = ? GROUP BY lower(section)`).bind(userId),
    env.DB.prepare(`SELECT CASE WHEN lower(evaluation_type) LIKE 'speaking%' THEN 'speaking' ELSE 'writing' END AS section,
      COUNT(*) AS evaluation_count, AVG(estimated_score) AS evaluation_score
      FROM ai_evaluations WHERE user_id = ? AND estimated_score IS NOT NULL GROUP BY section`).bind(userId),
    env.DB.prepare('SELECT section, skill, mastery, attempts FROM skill_mastery WHERE user_id = ? AND attempts > 0 ORDER BY mastery ASC, attempts DESC LIMIT 8').bind(userId),
  ]);

  const evidence = new Map<string, ScoreEvidence>();
  for (const item of responseRows.results as Array<Record<string, unknown>>) {
    const section = String(item.section) as ScoreEvidence['section'];
    if (!['reading', 'listening', 'speaking', 'writing'].includes(section)) continue;
    evidence.set(section, { section, attempts: Number(item.attempts ?? 0), correct: Number(item.correct ?? 0) });
  }
  for (const item of evaluationRows.results as Array<Record<string, unknown>>) {
    const section = String(item.section) as ScoreEvidence['section'];
    if (!['speaking', 'writing'].includes(section)) continue;
    const current = evidence.get(section) ?? { section, attempts: 0, correct: 0 };
    current.evaluationCount = Number(item.evaluation_count ?? 0);
    current.evaluationScore = Number(item.evaluation_score ?? 0);
    evidence.set(section, current);
  }

  const evidenceCount = [...evidence.values()].reduce((sum, item) => sum + item.attempts + (item.evaluationCount ?? 0), 0);
  if (evidenceCount === 0) return null;
  const scores = predictedSections([...evidence.values()]);
  const total = totalScore(scores);
  const sections = Object.fromEntries((Object.keys(scores) as Array<keyof typeof scores>).map((section) => {
    const item = evidence.get(section);
    const count = (item?.attempts ?? 0) + (item?.evaluationCount ?? 0);
    const score = scores[section];
    return [section, { score, confidence: score === null ? null : sectionConfidence(score, count), evidenceCount: count }];
  })) as PredictedScore['sections'];

  return {
    sections,
    total,
    confidence: total === null ? null : totalConfidence(total, evidenceCount),
    drivers: (masteryRows.results as Array<Record<string, unknown>>).map((row) => ({
      section: String(row.section), skill: String(row.skill), mastery: Number(row.mastery), attempts: Number(row.attempts),
    })),
    evidenceCount,
  };
}
