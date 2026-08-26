import { z } from 'zod';
import { getSpeakingEvaluator, getWritingEvaluator } from '@/lib/ai/providers';

const requestSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('speaking'), transcript: z.string().min(1).max(8_000), taskType: z.string().max(80), prompt: z.string().max(4_000) }),
  z.object({ type: z.literal('writing'), response: z.string().min(1).max(20_000), taskType: z.string().max(80), prompt: z.string().max(4_000) }),
]);
const buckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(request: Request) {
  const key = request.headers.get('oai-authenticated-user-id') ?? request.headers.get('cf-connecting-ip') ?? 'anonymous';
  const now = Date.now(); const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) { buckets.set(key, { count: 1, resetAt: now + 60_000 }); return false; }
  bucket.count += 1; return bucket.count > 12;
}

export async function POST(request: Request) {
  if (rateLimited(request)) return Response.json({ error: 'Evaluation limit reached. Try again in a minute.' }, { status: 429 });
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: 'Invalid evaluation request' }, { status: 400 });
  try {
    const evaluation = parsed.data.type === 'speaking'
      ? await getSpeakingEvaluator().evaluate(parsed.data)
      : await getWritingEvaluator().evaluate(parsed.data);
    return Response.json({ evaluation, modelIdentifier: 'configured-provider-or-demo-v1', rubricVersion: 'toefl-2026-unofficial-v1' });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Evaluation failed' }, { status: 502 });
  }
}
