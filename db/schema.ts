import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const audit = {
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
};

export const users = sqliteTable('users', {
  id: text('id').primaryKey(), email: text('email').notNull(), displayName: text('display_name'), ...audit,
}, (table) => [uniqueIndex('idx_users_email').on(table.email)]);

export const studentProfiles = sqliteTable('student_profiles', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  exam: text('exam').notNull().default('TOEFL iBT'), examDate: text('exam_date'), previousScore: integer('previous_score'),
  englishLevel: text('english_level'), nativeLanguage: text('native_language').default('Portuguese'),
  supportLanguage: text('support_language').notNull().default('english-portuguese'),
  onboardingCompleted: integer('onboarding_completed', { mode: 'boolean' }).notNull().default(false), ...audit,
}, (table) => [uniqueIndex('idx_profiles_user').on(table.userId)]);

export const studyGoals = sqliteTable('study_goals', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  targetScore: integer('target_score').notNull().default(115), weeklyMinutes: integer('weekly_minutes').notNull().default(360),
  preferredDaysJson: text('preferred_days_json').notNull().default('[]'), strongestSkill: text('strongest_skill'),
  weakestSkill: text('weakest_skill'), active: integer('active', { mode: 'boolean' }).notNull().default(true), ...audit,
}, (table) => [index('idx_goals_user_active').on(table.userId, table.active)]);

export const studyPlans = sqliteTable('study_plans', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  startDate: text('start_date').notNull(), endDate: text('end_date'), planJson: text('plan_json').notNull(),
  source: text('source').notNull().default('diagnostic'), version: integer('version').notNull().default(1), ...audit,
}, (table) => [index('idx_plans_user_start').on(table.userId, table.startDate)]);

export const lessons = sqliteTable('lessons', {
  id: text('id').primaryKey(), slug: text('slug').notNull(), title: text('title').notNull(), section: text('section').notNull(),
  taskType: text('task_type').notNull(), level: text('level').notNull(), contentJson: text('content_json').notNull(),
  estimatedMinutes: integer('estimated_minutes').notNull(), version: integer('version').notNull().default(1), ...audit,
}, (table) => [uniqueIndex('idx_lessons_slug_version').on(table.slug, table.version)]);

export const lessonProgress = sqliteTable('lesson_progress', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  lessonId: text('lesson_id').notNull().references(() => lessons.id), status: text('status').notNull().default('not-started'),
  masteryPercent: integer('mastery_percent').notNull().default(0), completedAt: text('completed_at'), ...audit,
}, (table) => [uniqueIndex('idx_lesson_progress_user_lesson').on(table.userId, table.lessonId)]);

export const questions = sqliteTable('questions', {
  id: text('id').primaryKey(), stableKey: text('stable_key').notNull(), version: integer('version').notNull().default(1),
  section: text('section').notNull(), taskType: text('task_type').notNull(), difficulty: text('difficulty').notNull(),
  topic: text('topic').notNull(), prompt: text('prompt').notNull(), passage: text('passage'), audioScript: text('audio_script'),
  audioAssetKey: text('audio_asset_key'), optionsJson: text('options_json'), correctAnswerJson: text('correct_answer_json'),
  explanation: text('explanation'), distractorExplanationsJson: text('distractor_explanations_json'), rubricJson: text('rubric_json'),
  skillsJson: text('skills_json').notNull(), estimatedSeconds: integer('estimated_seconds').notNull(),
  reviewStatus: text('review_status').notNull().default('draft'), contentHash: text('content_hash').notNull(), ...audit,
}, (table) => [
  uniqueIndex('idx_questions_key_version').on(table.stableKey, table.version),
  index('idx_questions_section_task_difficulty').on(table.section, table.taskType, table.difficulty),
  index('idx_questions_review').on(table.reviewStatus),
]);

export const testBlueprints = sqliteTable('test_blueprints', {
  id: text('id').primaryKey(), slug: text('slug').notNull(), name: text('name').notNull(), kind: text('kind').notNull(),
  version: integer('version').notNull().default(1), blueprintJson: text('blueprint_json').notNull(), activeFrom: text('active_from'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true), ...audit,
}, (table) => [uniqueIndex('idx_blueprints_slug_version').on(table.slug, table.version)]);

export const testAttempts = sqliteTable('test_attempts', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  blueprintId: text('blueprint_id').notNull().references(() => testBlueprints.id), mode: text('mode').notNull(),
  status: text('status').notNull().default('in-progress'), startedAt: text('started_at').notNull(), expiresAt: text('expires_at').notNull(),
  submittedAt: text('submitted_at'), runtimeState: text('runtime_state').notNull().default('{}'),
  totalScore: integer('total_score'), confidenceMin: integer('confidence_min'), confidenceMax: integer('confidence_max'),
  resultJson: text('result_json'), ...audit,
}, (table) => [index('idx_test_attempts_user_started').on(table.userId, table.startedAt)]);

export const sectionAttempts = sqliteTable('section_attempts', {
  id: text('id').primaryKey(), testAttemptId: text('test_attempt_id').notNull().references(() => testAttempts.id, { onDelete: 'cascade' }),
  section: text('section').notNull(), score: integer('score'), rawAccuracy: real('raw_accuracy'),
  allottedSeconds: integer('allotted_seconds').notNull(), usedSeconds: integer('used_seconds'), stateJson: text('state_json'), ...audit,
}, (table) => [uniqueIndex('idx_section_attempt_test_section').on(table.testAttemptId, table.section)]);

export const studentResponses = sqliteTable('student_responses', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: text('question_id').references(() => questions.id), testAttemptId: text('test_attempt_id').references(() => testAttempts.id, { onDelete: 'cascade' }),
  responseJson: text('response_json').notNull(), isCorrect: integer('is_correct', { mode: 'boolean' }), rawScore: real('raw_score'),
  responseSeconds: integer('response_seconds'), submittedAt: text('submitted_at').notNull(), ...audit,
}, (table) => [index('idx_responses_user_question').on(table.userId, table.questionId)]);

export const audioRecordings = sqliteTable('audio_recordings', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  responseId: text('response_id').references(() => studentResponses.id, { onDelete: 'set null' }), objectKey: text('object_key').notNull(),
  mimeType: text('mime_type').notNull(), byteSize: integer('byte_size').notNull(), durationMs: integer('duration_ms').notNull(),
  storageConsentId: text('storage_consent_id'), expiresAt: text('expires_at'), deletedAt: text('deleted_at'), ...audit,
}, (table) => [index('idx_recordings_user_created').on(table.userId, table.createdAt)]);

export const transcripts = sqliteTable('transcripts', {
  id: text('id').primaryKey(), recordingId: text('recording_id').notNull().references(() => audioRecordings.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(), providerModel: text('provider_model').notNull(), language: text('language').notNull().default('en'),
  text: text('text').notNull(), wordsJson: text('words_json'), ...audit,
}, (table) => [index('idx_transcripts_recording').on(table.recordingId)]);

export const aiEvaluations = sqliteTable('ai_evaluations', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  responseId: text('response_id').references(() => studentResponses.id, { onDelete: 'cascade' }), evaluationType: text('evaluation_type').notNull(),
  provider: text('provider').notNull(), modelIdentifier: text('model_identifier').notNull(), rubricVersion: text('rubric_version').notNull(),
  promptVersion: text('prompt_version').notNull(),
  learningResponseId: text('learning_response_id'),
  resultJson: text('result_json').notNull(), estimatedScore: integer('estimated_score'), confidenceMin: integer('confidence_min'),
  confidenceMax: integer('confidence_max'), ...audit,
}, (table) => [index('idx_evaluations_user_created').on(table.userId, table.createdAt)]);

export const skillMastery = sqliteTable('skill_mastery', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  section: text('section').notNull(), skill: text('skill').notNull(), attempts: integer('attempts').notNull().default(0),
  correct: real('correct').notNull().default(0), rollingAccuracy: real('rolling_accuracy').notNull().default(0),
  mastery: real('mastery').notNull().default(0), level: text('level').notNull().default('unseen'),
  evidenceCount: integer('evidence_count').notNull().default(0), lastPracticedAt: text('last_practiced_at'), nextReviewAt: text('next_review_at'), ...audit,
}, (table) => [uniqueIndex('idx_mastery_user_skill').on(table.userId, table.section, table.skill)]);

export const responses = sqliteTable('responses', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: text('question_id').notNull(), section: text('section').notNull(), taskType: text('task_type').notNull(),
  attemptId: text('attempt_id'), answerJson: text('answer_json').notNull(), isCorrect: integer('is_correct', { mode: 'boolean' }),
  partialCredit: real('partial_credit'), timeSpentSeconds: integer('time_spent_seconds').notNull(), createdAt: text('created_at').notNull(),
}, (table) => [index('idx_responses_user_created').on(table.userId, table.createdAt)]);

export const scoreSnapshots = sqliteTable('score_snapshots', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  source: text('source').notNull(), sourceId: text('source_id'), takenAt: text('taken_at').notNull(),
  reading: integer('reading'), listening: integer('listening'), speaking: integer('speaking'), writing: integer('writing'),
  total: integer('total').notNull(), confidenceLow: integer('confidence_low').notNull(), confidenceHigh: integer('confidence_high').notNull(),
}, (table) => [index('idx_score_snapshots_user_taken').on(table.userId, table.takenAt)]);

export const rateLimits = sqliteTable('rate_limits', {
  key: text('key').primaryKey(), count: integer('count').notNull(), resetAt: integer('reset_at').notNull(),
});

export const mistakeNotebookEntries = sqliteTable('mistake_notebook_entries', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: text('question_id').references(() => questions.id), originalPrompt: text('original_prompt').notNull(),
  studentResponse: text('student_response').notNull(), correctResponse: text('correct_response').notNull(),
  explanation: text('explanation').notNull(), section: text('section').notNull(), skill: text('skill').notNull(),
  errorCategory: text('error_category').notNull(), notes: text('notes'), repetitions: integer('repetitions').notNull().default(0),
  masteryStatus: text('mastery_status').notNull().default('learning'), ...audit,
}, (table) => [index('idx_mistakes_user_status').on(table.userId, table.masteryStatus)]);

export const vocabularyItems = sqliteTable('vocabulary_items', {
  id: text('id').primaryKey(), lemma: text('lemma').notNull(), definition: text('definition').notNull(),
  example: text('example').notNull(), topic: text('topic').notNull(), difficulty: text('difficulty').notNull(), ...audit,
}, (table) => [uniqueIndex('idx_vocabulary_lemma').on(table.lemma)]);

export const vocabularyReviews = sqliteTable('vocabulary_reviews', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  vocabularyId: text('vocabulary_id').notNull().references(() => vocabularyItems.id, { onDelete: 'cascade' }),
  easeFactor: real('ease_factor').notNull().default(2.5), intervalDays: integer('interval_days').notNull().default(1),
  repetitions: integer('repetitions').notNull().default(0), dueAt: text('due_at').notNull(), ...audit,
}, (table) => [uniqueIndex('idx_vocab_reviews_user_item').on(table.userId, table.vocabularyId)]);

export const tutorConversations = sqliteTable('tutor_conversations', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(), mode: text('mode').notNull().default('tutor'), messagesJson: text('messages_json').notNull().default('[]'),
  contextSnapshotJson: text('context_snapshot_json').notNull().default('{}'), ...audit,
}, (table) => [index('idx_tutor_user_updated').on(table.userId, table.updatedAt)]);

export const studySessions = sqliteTable('study_sessions', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityType: text('activity_type').notNull(), section: text('section'), startedAt: text('started_at').notNull(), endedAt: text('ended_at'),
  activeSeconds: integer('active_seconds').notNull().default(0), completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  metadataJson: text('metadata_json').notNull().default('{}'), ...audit,
}, (table) => [index('idx_sessions_user_started').on(table.userId, table.startedAt)]);

export const settings = sqliteTable('settings', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  key: text('key').notNull(), valueJson: text('value_json').notNull(), ...audit,
}, (table) => [uniqueIndex('idx_settings_user_key').on(table.userId, table.key)]);

export const consentRecords = sqliteTable('consent_records', {
  id: text('id').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  consentType: text('consent_type').notNull(), granted: integer('granted', { mode: 'boolean' }).notNull(),
  policyVersion: text('policy_version').notNull(), recordedAt: text('recorded_at').notNull(), withdrawnAt: text('withdrawn_at'), ...audit,
}, (table) => [index('idx_consent_user_type').on(table.userId, table.consentType)]);

export const deletionRecords = sqliteTable('deletion_records', {
  id: text('id').primaryKey(), userIdHash: text('user_id_hash').notNull(), scope: text('scope').notNull(),
  requestedAt: text('requested_at').notNull(), completedAt: text('completed_at'), status: text('status').notNull().default('requested'), ...audit,
});
