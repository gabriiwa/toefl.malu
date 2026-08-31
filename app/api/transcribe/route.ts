import { getSpeechToTextProvider } from '@/lib/ai/providers';
import { DAILY_PROVIDER_LIMIT } from '@/lib/rate-limit';
import { consumeDailyRateLimit, consumeRateLimit, ensureDatabaseSchema, requestUser, upsertUser } from '@/lib/server/database';

const MAX_BYTES = 12 * 1024 * 1024;
const allowedTypes = new Set(['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg']);

export async function POST(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request);
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  if (!(await consumeRateLimit(user.id, 'transcribe', 10))) {
    return Response.json({ error: 'Transcription limit reached. Try again in a minute.' }, { status: 429 });
  }

  const form = await request.formData();
  const audio = form.get('audio');
  if (!(audio instanceof File) || audio.size === 0 || audio.size > MAX_BYTES) {
    return Response.json({ error: 'Audio must be between 1 byte and 12 MB.' }, { status: 400 });
  }
  const mimeType = audio.type.split(';')[0];
  if (!allowedTypes.has(mimeType)) {
    return Response.json({ error: 'Unsupported audio format.' }, { status: 400 });
  }

  const provider = getSpeechToTextProvider();
  if (!provider) {
    return Response.json(
      { configured: false, error: 'Speech-to-text is not configured — feedback on this task is unavailable.' },
      { status: 503 },
    );
  }
  if (!(await consumeDailyRateLimit(user.id, 'transcribe', DAILY_PROVIDER_LIMIT))) {
    return Response.json({ error: 'Daily transcription limit reached. It resets tomorrow.' }, { status: 429 });
  }

  try {
    await upsertUser(user);
    const result = await provider.transcribe({ audio: await audio.arrayBuffer(), mimeType, languageHint: 'en' });
    return Response.json({
      configured: true,
      transcript: result.text,
      words: result.words ?? [],
      provider: provider.metadata.provider,
      model: provider.metadata.model,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Transcription failed. Replay the recording and try again.' },
      { status: 502 },
    );
  }
}
