import * as adaptive from '@/lib/adaptive';
import * as providers from '@/lib/ai/providers';
import * as schemas from '@/lib/ai/schemas';
import * as evidence from '@/lib/ai/verify-evidence';
import * as validator from '@/lib/content-validator';
import * as profile from '@/lib/profile-state';
import * as scoring from '@/lib/scoring';
import * as database from '@/lib/server/database';
import * as simulation from '@/lib/simulation';
import * as review from '@/lib/spaced-repetition';
import * as studyPlan from '@/lib/study-plan';
import * as timer from '@/lib/timer';
import * as alignment from '@/lib/word-alignment';
import * as blueprints from '@/config/test-blueprints';
import * as content from '@/content/index';
import * as academicDiscussions from '@/content/academic-discussions';
import * as academicPassages from '@/content/academic-passages';
import * as buildSentences from '@/content/build-sentences';
import * as completeWords from '@/content/complete-the-words';
import * as emailPrompts from '@/content/email-prompts';
import * as grammar from '@/content/grammar-drills';
import * as academicTalks from '@/content/listen-academic-talks';
import * as announcements from '@/content/listen-announcements';
import * as chooseResponse from '@/content/listen-choose-response';
import * as conversations from '@/content/listen-conversations';
import * as dailyLife from '@/content/read-daily-life';
import * as speaking from '@/content/speaking-tasks';
import * as vocabulary from '@/content/vocabulary';

/** Auditable registry: CI fails if any engine or content module is orphaned. */
export const engineManifest = {
  adaptive, providers, schemas, evidence, validator, profile, scoring, database,
  simulation, review, studyPlan, timer, alignment, blueprints, content,
  academicDiscussions, academicPassages, buildSentences, completeWords,
  emailPrompts, grammar, academicTalks, announcements, chooseResponse,
  conversations, dailyLife, speaking, vocabulary,
} as const;

export type RegisteredContentQuestion = import('@/content/types').Question;
