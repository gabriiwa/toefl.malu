import { env } from 'cloudflare:workers';
import { consumeRateLimit, ensureDatabaseSchema, requestUser, upsertUser } from '@/lib/server/database';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_DURATION_MS = 120_000;
const allowedTypes = new Set(['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg']);

export async function GET(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const result = await env.DB.prepare('SELECT id, mime_type, byte_size, duration_ms, created_at FROM audio_recordings WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 50').bind(user.id).all();
  return Response.json({ recordings: result.results });
}

export async function POST(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const form = await request.formData(); const file = form.get('audio');
  const durationMs = Number(form.get('durationMs')); const storageConsent = form.get('storageConsent') === 'true' || form.get('consent') === 'true';
  const trainingConsent = form.get('trainingConsent') === 'true';
  if (!storageConsent) return Response.json({ error: 'Audio-storage consent is required.' }, { status: 400 });
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) return Response.json({ error: 'Recording must be between 1 byte and 12 MB.' }, { status: 400 });
  const mimeType = file.type.split(';')[0];
  if (!allowedTypes.has(mimeType) || !Number.isFinite(durationMs) || durationMs <= 0 || durationMs > MAX_DURATION_MS) return Response.json({ error: 'Unsupported audio format or duration.' }, { status: 400 });
  if (!(await consumeRateLimit(user.id, 'recording-upload', 12))) return Response.json({ error: 'Upload limit reached. Try again in a minute.' }, { status: 429 });
  await upsertUser(user);
  const id = crypto.randomUUID(); const consentId = crypto.randomUUID(); const trainingConsentId = crypto.randomUUID();
  const objectKey = `${user.id}/${id}`; const now = new Date().toISOString();
  await env.FILES.put(objectKey, await file.arrayBuffer(), { httpMetadata: { contentType: mimeType }, customMetadata: { owner: user.id } });
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO consent_records (id, user_id, consent_type, granted, policy_version, recorded_at, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?, ?, ?)')
        .bind(consentId, user.id, 'audio-storage', '2026-08', now, now, now),
      env.DB.prepare('INSERT INTO consent_records (id, user_id, consent_type, granted, policy_version, recorded_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(trainingConsentId, user.id, 'model-training', trainingConsent ? 1 : 0, '2026-08', now, now, now),
      env.DB.prepare('INSERT INTO audio_recordings (id, user_id, object_key, mime_type, byte_size, duration_ms, storage_consent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, user.id, objectKey, mimeType, file.size, durationMs, consentId, now, now),
    ]);
  } catch (error) {
    await env.FILES.delete(objectKey);
    throw error;
  }
  return Response.json({ id, playbackUrl: `/api/recordings/${id}` }, { status: 201 });
}

export async function DELETE(request: Request) {
  await ensureDatabaseSchema();
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const id = new URL(request.url).searchParams.get('id'); if (!id) return Response.json({ error: 'Recording id required.' }, { status: 400 });
  const row = await env.DB.prepare('SELECT object_key FROM audio_recordings WHERE id = ? AND user_id = ? AND deleted_at IS NULL').bind(id, user.id).first<{ object_key: string }>();
  if (!row) return Response.json({ error: 'Recording not found.' }, { status: 404 });
  const now=new Date().toISOString();
  await env.FILES.delete(row.object_key);
  await env.DB.batch([
    env.DB.prepare('UPDATE audio_recordings SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?').bind(now,now,id,user.id),
    env.DB.prepare('INSERT INTO consent_records (id,user_id,consent_type,granted,policy_version,recorded_at,withdrawn_at,created_at,updated_at) VALUES (?,?,?,0,?,?,?,?,?)')
      .bind(crypto.randomUUID(),user.id,'audio-storage','2026-08',now,now,now,now),
  ]);
  return Response.json({ ok: true });
}
