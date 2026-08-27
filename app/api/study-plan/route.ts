import { z } from 'zod';
import { ensureDatabaseSchema, getLatestStudyPlan, requestUser } from '@/lib/server/database';

const daySchema = z.object({
  day: z.string().min(1).max(24),
  minutes: z.number().int().positive().max(24 * 60),
  focus: z.object({
    section: z.string().min(1).max(32),
    skill: z.string().min(1).max(64),
    mastery: z.number().min(0).max(1),
  }),
  activities: z.array(z.string().min(1).max(80)).min(1).max(8),
});

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });

  const row = await getLatestStudyPlan(user.id);

  if (!row) return Response.json({ plan: null });
  let stored: unknown;
  try { stored = JSON.parse(row.plan_json); } catch { return Response.json({ error: 'The saved study plan is unreadable.' }, { status: 500 }); }
  const parsed = z.array(daySchema).min(1).safeParse(stored);
  if (!parsed.success) return Response.json({ error: 'The saved study plan is invalid.' }, { status: 500 });

  return Response.json({
    plan: {
      id: row.id,
      startDate: row.start_date,
      endDate: row.end_date,
      source: row.source,
      version: row.version,
      createdAt: row.created_at,
      days: parsed.data,
    },
  });
}
