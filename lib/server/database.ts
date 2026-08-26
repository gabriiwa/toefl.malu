import { env } from 'cloudflare:workers';

export async function ensureRuntimeTables() {
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL, display_name TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, key TEXT NOT NULL, value_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_settings_user_key ON settings(user_id, key)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS audio_recordings (id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, response_id TEXT, object_key TEXT NOT NULL, mime_type TEXT NOT NULL, byte_size INTEGER NOT NULL, duration_ms INTEGER NOT NULL, storage_consent_id TEXT, expires_at TEXT, deleted_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_recordings_user_created ON audio_recordings(user_id, created_at)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS deletion_records (id TEXT PRIMARY KEY NOT NULL, user_id_hash TEXT NOT NULL, scope TEXT NOT NULL, requested_at TEXT NOT NULL, completed_at TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)'),
  ]);
}

export function requestUser(request: Request) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  if (!id || !email) return null;
  return { id, email };
}

export async function upsertUser(user: { id: string; email: string }) {
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, updated_at = excluded.updated_at')
    .bind(user.id, user.email, now, now).run();
}
