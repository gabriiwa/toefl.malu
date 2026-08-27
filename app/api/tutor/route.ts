import { z } from 'zod';
import { getTutorProvider } from '@/lib/ai/providers';
import { consumeRateLimit, ensureDatabaseSchema, hasActiveStrictAttempt, requestUser } from '@/lib/server/database';

const schema = z.object({
  message: z.string().min(1).max(4_000),
  context: z.record(z.string(), z.unknown()).default({}),
}).strict();

export async function POST(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (await hasActiveStrictAttempt(user.id)) {
    return Response.json({ error: 'Tutor is disabled during active tests.' }, { status: 423 });
  }
  if (!(await consumeRateLimit(user.id, 'tutor', 20))) {
    return Response.json({ error: 'Tutor limit reached. Try again in a minute.' }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: 'Invalid tutor request.' }, { status: 400 });
  const provider = getTutorProvider();
  if (!provider) {
    return Response.json(
      { configured: false, error: 'AI tutoring is not configured — coaching is unavailable.' },
      { status: 503 },
    );
  }
  try {
    const message = parsed.data.message.replaceAll('\0', '').trim();
    return Response.json({
      configured: true,
      reply: await provider.reply({ message, context: parsed.data.context }),
      provider: provider.metadata.provider,
      model: provider.metadata.model,
    });
  } catch {
    return Response.json({ error: 'The tutor is temporarily unavailable.' }, { status: 502 });
  }
}
