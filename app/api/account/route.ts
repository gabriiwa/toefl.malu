import { env } from 'cloudflare:workers';
import { ensureRuntimeTables, requestUser } from '@/lib/server/database';

export async function GET(request: Request) {
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  await ensureRuntimeTables();
  const [settings, recordings] = await env.DB.batch([
    env.DB.prepare('SELECT key, value_json, created_at, updated_at FROM settings WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT id, mime_type, byte_size, duration_ms, created_at FROM audio_recordings WHERE user_id = ? AND deleted_at IS NULL').bind(user.id),
  ]);
  return Response.json({ exportedAt: new Date().toISOString(), profile: { email: user.email }, settings: settings.results, recordings: recordings.results });
}

export async function DELETE(request: Request) {
  const user = requestUser(request); if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  await ensureRuntimeTables();
  const recordings = await env.DB.prepare('SELECT object_key FROM audio_recordings WHERE user_id = ? AND deleted_at IS NULL').bind(user.id).all<{ object_key: string }>();
  await Promise.all(recordings.results.map((row) => env.FILES.delete(row.object_key)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.id));
  const hash = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
    env.DB.prepare('INSERT INTO deletion_records (id, user_id_hash, scope, requested_at, completed_at, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), hash, 'account-and-audio', now, now, 'completed', now, now),
  ]);
  return Response.json({ ok: true, deletedAt: now });
}
