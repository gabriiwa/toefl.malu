import { env } from "cloudflare:workers";
import { z } from "zod";
import {
  ensureDatabaseSchema,
  requestUser,
  upsertUser,
} from "@/lib/server/database";
import { mergeProfileState } from "@/lib/profile-state";

const stateSchema = z
  .object({
    targetScore: z.number().int().min(0).max(120).optional(),
    onboardingCompleted: z.boolean().optional(),
    examDate: z.string().max(32).optional(),
    weeklyHours: z.number().min(1).max(40).optional(),
    preferredDays: z.array(z.string().max(12)).max(7).optional(),
    supportLanguage: z.enum(["english", "english-portuguese"]).optional(),
    strongestSkill: z.string().max(32).optional(),
    weakestSkill: z.string().max(32).optional(),
    draft: z.string().max(20_000).optional(),
    progress: z.record(z.string(), z.number()).optional(),
    reducedMotion: z.boolean().optional(),
    highContrastCharts: z.boolean().optional(),
    extendedTimer: z.boolean().optional(),
    largerText: z.boolean().optional(),
  })
  .strict();

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user)
    return Response.json(
      { error: "Sign in to load saved progress." },
      { status: 401 },
    );
  await upsertUser(user);
  const [row, learningEvidence] = await Promise.all([
    env.DB.prepare("SELECT value_json FROM settings WHERE user_id = ? AND key = ?")
      .bind(user.id, "coach-state").first<{ value_json: string }>(),
    env.DB.prepare("SELECT id FROM responses WHERE user_id = ? LIMIT 1")
      .bind(user.id).first<{ id: string }>(),
  ]);
  return Response.json({
    state: row ? JSON.parse(row.value_json) : null,
    hasLearningEvidence: Boolean(learningEvidence),
  });
}

export async function PUT(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user)
    return Response.json(
      { error: "Sign in to save progress." },
      { status: 401 },
    );
  const parsed = stateSchema.safeParse(await request.json());
  if (!parsed.success)
    return Response.json(
      { error: "Invalid profile data", details: parsed.error.flatten() },
      { status: 400 },
    );
  await upsertUser(user);
  const now = new Date().toISOString();
  const existing = await env.DB.prepare(
    "SELECT value_json FROM settings WHERE user_id = ? AND key = ?",
  )
    .bind(user.id, "coach-state")
    .first<{ value_json: string }>();
  const previous = existing ? JSON.parse(existing.value_json) : {};
  const nextState = mergeProfileState(previous, parsed.data);
  await env.DB.prepare(
    `INSERT INTO settings (id, user_id, key, value_json, created_at, updated_at) VALUES (?, ?, 'coach-state', ?, ?, ?)
    ON CONFLICT(user_id, key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
  )
    .bind(crypto.randomUUID(), user.id, JSON.stringify(nextState), now, now)
    .run();
  return Response.json({ ok: true, savedAt: now });
}
