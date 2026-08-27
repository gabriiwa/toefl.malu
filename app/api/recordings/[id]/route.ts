import { env } from 'cloudflare:workers';
import { ensureDatabaseSchema, requestUser } from '@/lib/server/database';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureDatabaseSchema();
  const user = requestUser(request); if (!user) return new Response('Sign in required.', { status: 401 });
  const { id } = await context.params;
  const row = await env.DB.prepare('SELECT object_key, mime_type FROM audio_recordings WHERE id = ? AND user_id = ? AND deleted_at IS NULL').bind(id, user.id).first<{ object_key: string; mime_type: string }>();
  if (!row) return new Response('Not found.', { status: 404 });
  const object = await env.FILES.get(row.object_key); if (!object) return new Response('Not found.', { status: 404 });
  return new Response(object.body, { headers: { 'content-type': row.mime_type, 'cache-control': 'private, no-store', 'content-disposition': 'inline' } });
}
