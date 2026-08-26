import { env } from 'cloudflare:workers';
import { ensureRuntimeTables, requestUser, upsertUser } from '@/lib/server/database';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_DURATION_MS = 120_000;
const allowedTypes = new Set(['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg']);

export async function GET(request: Request) {
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  await ensureRuntimeTables();
  const result = await env.DB.prepare('SELECT id, mime_type, byte_size, duration_ms, created_at FROM audio_recordings WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 50').bind(user.id).all();
  return Response.json({ recordings: result.results });
}

export async function POST(request: Request) {
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const form = await request.formData(); const file = form.get('audio');
  const durationMs = Number(form.get('durationMs')); const consent = form.get('consent') === 'true';
  if (!consent) return Response.json({ error: 'Audio-storage consent is required.' }, { status: 400 });
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) return Response.json({ error: 'Recording must be between 1 byte and 12 MB.' }, { status: 400 });
  const mimeType = file.type.split(';')[0];
  if (!allowedTypes.has(mimeType) || !Number.isFinite(durationMs) || durationMs <= 0 || durationMs > MAX_DURATION_MS) return Response.json({ error: 'Unsupported audio format or duration.' }, { status: 400 });
  await ensureRuntimeTables(); await upsertUser(user);
  const id = crypto.randomUUID(); const objectKey = `${user.id}/${id}`; const now = new Date().toISOString();
  await env.FILES.put(objectKey, await file.arrayBuffer(), { httpMetadata: { contentType: mimeType }, customMetadata: { owner: user.id } });
  await env.DB.prepare('INSERT INTO audio_recordings (id, user_id, object_key, mime_type, byte_size, duration_ms, storage_consent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, objectKey, mimeType, file.size, durationMs, `audio-consent:${now}`, now, now).run();
  return Response.json({ id, playbackUrl: `/api/recordings/${id}` }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const id = new URL(request.url).searchParams.get('id'); if (!id) return Response.json({ error: 'Recording id required.' }, { status: 400 });
  await ensureRuntimeTables();
  const row = await env.DB.prepare('SELECT object_key FROM audio_recordings WHERE id = ? AND user_id = ? AND deleted_at IS NULL').bind(id, user.id).first<{ object_key: string }>();
  if (!row) return Response.json({ error: 'Recording not found.' }, { status: 404 });
  await env.FILES.delete(row.object_key); await env.DB.prepare('UPDATE audio_recordings SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?').bind(new Date().toISOString(), new Date().toISOString(), id, user.id).run();
  return Response.json({ ok: true });
}
