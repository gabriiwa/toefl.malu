import { env } from 'cloudflare:workers';
import { z } from 'zod';

const responseSchema = z.object({ transcript: z.string().min(1).max(8_000), words: z.array(z.unknown()).optional() });
const MAX_BYTES = 12 * 1024 * 1024;
export async function POST(request: Request) {
  const form = await request.formData(); const audio = form.get('audio'); const expectedText = String(form.get('expectedText') ?? '').slice(0, 1_000);
  if (!(audio instanceof File) || audio.size === 0 || audio.size > MAX_BYTES) return Response.json({ error: 'Audio must be between 1 byte and 12 MB.' }, { status: 400 });
  if (!env.SPEECH_TO_TEXT_PROVIDER_URL || !env.SPEECH_TO_TEXT_API_KEY) {
    return Response.json({ transcript: expectedText || 'Demo transcription requires configured speech-to-text for open responses.', words: [], mode: 'demo' });
  }
  const upstream = new FormData(); upstream.append('audio', audio, audio.name); upstream.append('language', 'en'); upstream.append('timestamps', 'word');
  try {
    const response = await fetch(env.SPEECH_TO_TEXT_PROVIDER_URL, { method: 'POST', headers: { authorization: `Bearer ${env.SPEECH_TO_TEXT_API_KEY}` }, body: upstream, signal: AbortSignal.timeout(25_000) });
    if (!response.ok) throw new Error('Speech provider failed');
    const parsed = responseSchema.parse(await response.json());
    return Response.json({ ...parsed, mode: 'provider' });
  } catch { return Response.json({ error: 'Transcription failed. Replay the recording and try again.' }, { status: 502 }); }
}
