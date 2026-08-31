import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getSpeakingEvaluator, getWritingEvaluator } from '@/lib/ai/providers';
import { assertEvidenceGrounded, AiValidationError } from '@/lib/ai/verify-evidence';
import { DAILY_PROVIDER_LIMIT } from '@/lib/rate-limit';
import { consumeDailyRateLimit, consumeRateLimit, ensureDatabaseSchema, requestUser, upsertUser } from '@/lib/server/database';
import { alignWords } from '@/lib/word-alignment';

const wordSchema = z.object({ word: z.string(), start: z.number().optional(), end: z.number().optional() });
const requestSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('speaking'), transcript: z.string().min(1).max(8_000),
    taskType: z.string().min(1).max(80), prompt: z.string().min(1).max(4_000),
    durationMs: z.number().int().min(0).max(180_000),
    responseWindowSeconds: z.number().int().min(1).max(180),
    referenceSentence: z.string().max(4_000).optional(), words: z.array(wordSchema).max(2_000).optional(),
    responseId: z.string().uuid().optional(),
  }).strict(),
  z.object({
    type: z.literal('writing'), response: z.string().min(1).max(20_000),
    taskType: z.string().min(1).max(80), prompt: z.string().min(1).max(4_000),
    responseId: z.string().uuid().optional(),
  }).strict(),
]);

export async function POST(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (!(await consumeRateLimit(user.id, 'evaluation', 12))) {
    return Response.json({ error: 'Evaluation limit reached. Try again in a minute.' }, { status: 429 });
  }
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: 'Invalid evaluation request', details: parsed.error.flatten() }, { status: 400 });
  }

  const provider = parsed.data.type === 'speaking' ? getSpeakingEvaluator() : getWritingEvaluator();
  if (!provider) {
    return Response.json(
      { configured: false, error: 'AI evaluation is not configured — feedback on this task is unavailable.' },
      { status: 503 },
    );
  }
  if (!(await consumeDailyRateLimit(user.id, 'evaluation', DAILY_PROVIDER_LIMIT))) {
    return Response.json({ error: 'Daily evaluation limit reached. It resets tomorrow.' }, { status: 429 });
  }

  try {
    await upsertUser(user);
    if (parsed.data.responseId) {
      const response = await env.DB.prepare('SELECT id FROM responses WHERE id = ? AND user_id = ?')
        .bind(parsed.data.responseId, user.id).first();
      if (!response) return Response.json({ error: 'Response not found.' }, { status: 404 });
    }

    const evaluation = parsed.data.type === 'speaking'
      ? await getSpeakingEvaluator()!.evaluate({
          transcript: parsed.data.transcript,
          taskType: parsed.data.taskType,
          prompt: parsed.data.prompt,
          durationMs: parsed.data.durationMs,
          responseWindowSeconds: parsed.data.responseWindowSeconds,
          referenceSentence: parsed.data.referenceSentence,
          words: parsed.data.words,
          wordAlignment: parsed.data.referenceSentence
            ? alignWords(parsed.data.referenceSentence, parsed.data.transcript)
            : undefined,
        })
      : await getWritingEvaluator()!.evaluate({
          response: parsed.data.response,
          taskType: parsed.data.taskType,
          prompt: parsed.data.prompt,
        });

    const source = parsed.data.type === 'speaking' ? parsed.data.transcript : parsed.data.response;
    assertEvidenceGrounded(evaluation, source);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await env.DB.prepare(`INSERT INTO ai_evaluations
      (id, user_id, learning_response_id, evaluation_type, provider, model_identifier, rubric_version, prompt_version, result_json, estimated_score, confidence_min, confidence_max, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        id, user.id, parsed.data.responseId ?? null, parsed.data.type,
        provider.metadata.provider, provider.metadata.model, provider.metadata.rubricVersion,
        provider.metadata.promptVersion, JSON.stringify(evaluation), Math.round(evaluation.estimatedSectionScore),
        evaluation.confidenceRange.minimum, evaluation.confidenceRange.maximum, now, now,
      ).run();

    return Response.json({
      configured: true, evaluation, evaluationId: id,
      provider: provider.metadata.provider, modelIdentifier: provider.metadata.model,
      rubricVersion: provider.metadata.rubricVersion, promptVersion: provider.metadata.promptVersion,
    });
  } catch (error) {
    const status = error instanceof AiValidationError ? 422 : 502;
    return Response.json({ error: error instanceof Error ? error.message : 'Evaluation failed' }, { status });
  }
}
