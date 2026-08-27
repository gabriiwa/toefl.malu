import { z } from 'zod';
import { getTextToSpeechProvider } from '@/lib/ai/providers';
import { consumeRateLimit, ensureDatabaseSchema, requestUser } from '@/lib/server/database';

const schema = z.object({
  text: z.string().min(1).max(4_000),
  voice: z.enum(['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'marin', 'cedar']).optional(),
}).strict();

export async function POST(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (!(await consumeRateLimit(user.id, 'speech', 20))) {
    return Response.json({ error: 'Audio generation limit reached. Try again in a minute.' }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: 'Invalid speech request.' }, { status: 400 });
  const provider = getTextToSpeechProvider();
  if (!provider) {
    return Response.json({ configured: false, error: 'High-quality task audio is not configured.' }, { status: 503 });
  }
  try {
    const audio = await provider.synthesize(parsed.data);
    return new Response(audio, {
      headers: {
        'content-type': 'audio/mpeg',
        'cache-control': 'private, no-store',
        'x-provider': provider.metadata.provider,
        'x-provider-model': provider.metadata.model,
      },
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Audio generation failed.' }, { status: 502 });
  }
}
