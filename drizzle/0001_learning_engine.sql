PRAGMA foreign_keys = ON;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS responses (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  section TEXT NOT NULL,
  task_type TEXT NOT NULL,
  attempt_id TEXT,
  answer_json TEXT NOT NULL,
  is_correct INTEGER CHECK(is_correct IN (0,1)),
  partial_credit REAL CHECK(partial_credit IS NULL OR (partial_credit >= 0 AND partial_credit <= 1)),
  time_spent_seconds INTEGER NOT NULL CHECK(time_spent_seconds >= 0),
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_responses_user_created ON responses(user_id, created_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_responses_attempt ON responses(attempt_id, created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS score_snapshots (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK(source IN ('diagnostic','mock','section_test','rolling')),
  source_id TEXT,
  taken_at TEXT NOT NULL,
  reading INTEGER CHECK(reading BETWEEN 0 AND 30),
  listening INTEGER CHECK(listening BETWEEN 0 AND 30),
  speaking INTEGER CHECK(speaking BETWEEN 0 AND 30),
  writing INTEGER CHECK(writing BETWEEN 0 AND 30),
  total INTEGER NOT NULL CHECK(total BETWEEN 0 AND 120),
  confidence_low INTEGER NOT NULL CHECK(confidence_low BETWEEN 0 AND 120),
  confidence_high INTEGER NOT NULL CHECK(confidence_high BETWEEN 0 AND 120)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_score_snapshots_user_taken ON score_snapshots(user_id, taken_at DESC);
--> statement-breakpoint
ALTER TABLE skill_mastery ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE skill_mastery ADD COLUMN correct REAL NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE skill_mastery ADD COLUMN rolling_accuracy REAL NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE skill_mastery ADD COLUMN level TEXT NOT NULL DEFAULT 'unseen';
--> statement-breakpoint
ALTER TABLE skill_mastery ADD COLUMN last_practiced_at TEXT;
--> statement-breakpoint
ALTER TABLE test_attempts ADD COLUMN expires_at TEXT;
--> statement-breakpoint
ALTER TABLE test_attempts ADD COLUMN runtime_state TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE ai_evaluations ADD COLUMN prompt_version TEXT NOT NULL DEFAULT 'toefl-2026-v2';
--> statement-breakpoint
ALTER TABLE ai_evaluations ADD COLUMN learning_response_id TEXT REFERENCES responses(id) ON DELETE CASCADE;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
--> statement-breakpoint
PRAGMA optimize;
