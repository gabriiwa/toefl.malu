import { z } from 'zod';
import { getTutorProvider } from '@/lib/ai/providers';

const schema = z.object({ message: z.string().min(1).max(4_000), activeTest: z.boolean().default(false), context: z.record(z.string(), z.unknown()).default({}) }).strict();
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: 'Invalid tutor request.' }, { status: 400 });
  if (parsed.data.activeTest) return Response.json({ error: 'Tutor is disabled during active tests.' }, { status: 423 });
  const message = parsed.data.message.replaceAll('\0', '').trim();
  try { return Response.json({ reply: await getTutorProvider().reply({ message, context: parsed.data.context }) }); }
  catch { return Response.json({ error: 'The tutor is temporarily unavailable.' }, { status: 502 }); }
}
