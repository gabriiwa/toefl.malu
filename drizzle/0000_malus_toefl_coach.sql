PRAGMA foreign_keys = ON;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL UNIQUE, display_name TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS student_profiles (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  exam TEXT NOT NULL DEFAULT 'TOEFL iBT', exam_date TEXT, previous_score INTEGER CHECK(previous_score BETWEEN 0 AND 120),
  english_level TEXT, native_language TEXT DEFAULT 'Portuguese', support_language TEXT NOT NULL DEFAULT 'english-portuguese',
  onboarding_completed INTEGER NOT NULL DEFAULT 0 CHECK(onboarding_completed IN (0,1)), created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS study_goals (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_score INTEGER NOT NULL DEFAULT 115 CHECK(target_score BETWEEN 0 AND 120), weekly_minutes INTEGER NOT NULL DEFAULT 360,
  preferred_days_json TEXT NOT NULL DEFAULT '[]', strongest_skill TEXT, weakest_skill TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_goals_user_active ON study_goals(user_id, active);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS study_plans (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, start_date TEXT NOT NULL,
  end_date TEXT, plan_json TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'diagnostic', version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_plans_user_start ON study_plans(user_id, start_date);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY NOT NULL, slug TEXT NOT NULL, title TEXT NOT NULL, section TEXT NOT NULL, task_type TEXT NOT NULL,
  level TEXT NOT NULL, content_json TEXT NOT NULL, estimated_minutes INTEGER NOT NULL CHECK(estimated_minutes > 0),
  version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(slug, version)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS lesson_progress (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES lessons(id), status TEXT NOT NULL DEFAULT 'not-started',
  mastery_percent INTEGER NOT NULL DEFAULT 0 CHECK(mastery_percent BETWEEN 0 AND 100), completed_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(user_id, lesson_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY NOT NULL, stable_key TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, section TEXT NOT NULL,
  task_type TEXT NOT NULL, difficulty TEXT NOT NULL, topic TEXT NOT NULL, prompt TEXT NOT NULL, passage TEXT,
  audio_script TEXT, audio_asset_key TEXT, options_json TEXT, correct_answer_json TEXT, explanation TEXT,
  distractor_explanations_json TEXT, rubric_json TEXT, skills_json TEXT NOT NULL, estimated_seconds INTEGER NOT NULL CHECK(estimated_seconds > 0),
  review_status TEXT NOT NULL DEFAULT 'draft', content_hash TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  UNIQUE(stable_key, version)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_questions_section_task_difficulty ON questions(section, task_type, difficulty);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_questions_review ON questions(review_status);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS test_blueprints (
  id TEXT PRIMARY KEY NOT NULL, slug TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
  blueprint_json TEXT NOT NULL, active_from TEXT, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(slug, version)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS test_attempts (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blueprint_id TEXT NOT NULL REFERENCES test_blueprints(id), mode TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'in-progress',
  started_at TEXT NOT NULL, submitted_at TEXT, total_score INTEGER CHECK(total_score BETWEEN 0 AND 120),
  confidence_min INTEGER CHECK(confidence_min BETWEEN 0 AND 120), confidence_max INTEGER CHECK(confidence_max BETWEEN 0 AND 120),
  result_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_test_attempts_user_started ON test_attempts(user_id, started_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS section_attempts (
  id TEXT PRIMARY KEY NOT NULL, test_attempt_id TEXT NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
  section TEXT NOT NULL, score INTEGER CHECK(score BETWEEN 0 AND 30), raw_accuracy REAL CHECK(raw_accuracy BETWEEN 0 AND 1),
  allotted_seconds INTEGER NOT NULL CHECK(allotted_seconds > 0), used_seconds INTEGER CHECK(used_seconds >= 0), state_json TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(test_attempt_id, section)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS student_responses (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT REFERENCES questions(id), test_attempt_id TEXT REFERENCES test_attempts(id) ON DELETE CASCADE,
  response_json TEXT NOT NULL, is_correct INTEGER CHECK(is_correct IN (0,1)), raw_score REAL,
  response_seconds INTEGER CHECK(response_seconds >= 0), submitted_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_responses_user_question ON student_responses(user_id, question_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, consent_type TEXT NOT NULL,
  granted INTEGER NOT NULL CHECK(granted IN (0,1)), policy_version TEXT NOT NULL, recorded_at TEXT NOT NULL,
  withdrawn_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_consent_user_type ON consent_records(user_id, consent_type);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS audio_recordings (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  response_id TEXT REFERENCES student_responses(id) ON DELETE SET NULL, object_key TEXT NOT NULL, mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK(byte_size > 0), duration_ms INTEGER NOT NULL CHECK(duration_ms BETWEEN 1 AND 120000),
  storage_consent_id TEXT, expires_at TEXT, deleted_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_recordings_user_created ON audio_recordings(user_id, created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS transcripts (
  id TEXT PRIMARY KEY NOT NULL, recording_id TEXT NOT NULL REFERENCES audio_recordings(id) ON DELETE CASCADE,
  provider TEXT NOT NULL, provider_model TEXT NOT NULL, language TEXT NOT NULL DEFAULT 'en', text TEXT NOT NULL,
  words_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_transcripts_recording ON transcripts(recording_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS ai_evaluations (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  response_id TEXT REFERENCES student_responses(id) ON DELETE CASCADE, evaluation_type TEXT NOT NULL,
  provider TEXT NOT NULL, model_identifier TEXT NOT NULL, rubric_version TEXT NOT NULL, result_json TEXT NOT NULL,
  estimated_score INTEGER CHECK(estimated_score BETWEEN 0 AND 30), confidence_min INTEGER CHECK(confidence_min BETWEEN 0 AND 30),
  confidence_max INTEGER CHECK(confidence_max BETWEEN 0 AND 30), created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_evaluations_user_created ON ai_evaluations(user_id, created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS skill_mastery (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, section TEXT NOT NULL,
  skill TEXT NOT NULL, mastery REAL NOT NULL DEFAULT 0 CHECK(mastery BETWEEN 0 AND 1), evidence_count INTEGER NOT NULL DEFAULT 0,
  next_review_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(user_id, section, skill)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mistake_notebook_entries (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT REFERENCES questions(id), original_prompt TEXT NOT NULL, student_response TEXT NOT NULL,
  correct_response TEXT NOT NULL, explanation TEXT NOT NULL, section TEXT NOT NULL, skill TEXT NOT NULL,
  error_category TEXT NOT NULL, notes TEXT, repetitions INTEGER NOT NULL DEFAULT 0, mastery_status TEXT NOT NULL DEFAULT 'learning',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_mistakes_user_status ON mistake_notebook_entries(user_id, mastery_status);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS vocabulary_items (
  id TEXT PRIMARY KEY NOT NULL, lemma TEXT NOT NULL UNIQUE, definition TEXT NOT NULL, example TEXT NOT NULL,
  topic TEXT NOT NULL, difficulty TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS vocabulary_reviews (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocabulary_id TEXT NOT NULL REFERENCES vocabulary_items(id) ON DELETE CASCADE, ease_factor REAL NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 1, repetitions INTEGER NOT NULL DEFAULT 0, due_at TEXT NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(user_id, vocabulary_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS tutor_conversations (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'tutor', messages_json TEXT NOT NULL DEFAULT '[]', context_snapshot_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_tutor_user_updated ON tutor_conversations(user_id, updated_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, activity_type TEXT NOT NULL,
  section TEXT, started_at TEXT NOT NULL, ended_at TEXT, active_seconds INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1)), metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_sessions_user_started ON study_sessions(user_id, started_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL, value_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(user_id, key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS deletion_records (
  id TEXT PRIMARY KEY NOT NULL, user_id_hash TEXT NOT NULL, scope TEXT NOT NULL, requested_at TEXT NOT NULL,
  completed_at TEXT, status TEXT NOT NULL DEFAULT 'requested', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
PRAGMA optimize;
