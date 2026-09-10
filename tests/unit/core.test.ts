import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { globSync } from 'node:fs';
import { predictedSections, rawAccuracyToSectionScore, sectionConfidence, totalConfidence, totalScore, validateTarget } from '@/lib/scoring';
import { selectAdaptiveQuestion } from '@/lib/adaptive';
import { generateStudyPlan } from '@/lib/study-plan';
import { elapsedSecondsSince, tickTimer, timerWarning } from '@/lib/timer';
import { canAccessRecording, isActionAllowed, recoverAutosave } from '@/lib/simulation';
import { speakingEvaluationSchema, writingEvaluationSchema } from '@/lib/ai/schemas';
import { assertEvidenceGrounded, AiValidationError } from '@/lib/ai/verify-evidence';
import { alignWords } from '@/lib/word-alignment';
import { contentCounts, grammarDrills, questionBank, vocabulary } from '@/content';
import { validateGrammarDrills, validateQuestionBank, validateVocabulary, validSentenceOrdering } from '@/lib/content-validator';
import { diagnostic2026, fullTest2026, fullTestB2026, selectBlueprintPool } from '@/config/test-blueprints';
import { mergeProfileState } from '@/lib/profile-state';
import { selectRotatingItem } from '@/lib/rotation';
import { lessonLibrary } from '@/content/lessons';
import { migrationStatements, schemaInventory } from '@/lib/server/schema';
import { DAILY_PROVIDER_LIMIT, secondsUntilNextUtcDay } from '@/lib/rate-limit';
import { formatSkillLabel } from '@/lib/skill-labels';

describe('differential score calculations', () => {
  it('produces materially different scores for different accuracy', () => {
    expect(rawAccuracyToSectionScore(0.9)).toBeGreaterThan(rawAccuracyToSectionScore(0.5));
  });
  it('narrows confidence as evidence grows on both scales', () => {
    const sparseSection = sectionConfidence(22, 3); const denseSection = sectionConfidence(22, 20);
    const sparseTotal = totalConfidence(88, 12); const denseTotal = totalConfidence(88, 80);
    expect(sparseSection[1] - sparseSection[0]).toBeGreaterThan(denseSection[1] - denseSection[0]);
    expect(sparseTotal[1] - sparseTotal[0]).toBeGreaterThan(denseTotal[1] - denseTotal[0]);
  });
  it('always sums sections and validates every target above the maximum consistently', () => {
    expect(totalScore({ reading: 18, listening: 20, speaking: 14, writing: 16 })).toBe(68);
    for (const target of [121, 130, 999]) expect(validateTarget(target).message).toContain('maximum supported TOEFL score');
  });
  it('keeps missing section evidence unknown and refuses to manufacture a total', () => {
    const sections = predictedSections([{ section: 'reading', correct: 4, attempts: 5 }]);
    expect(sections.reading).toBeGreaterThan(0);
    expect(sections).toMatchObject({ listening: null, speaking: null, writing: null });
    expect(totalScore(sections)).toBeNull();
  });
});

describe('provider spending limits', () => {
  it('caps each provider operation at sixty uses until the next UTC day', () => {
    expect(DAILY_PROVIDER_LIMIT).toBe(60);
    expect(secondsUntilNextUtcDay(new Date('2026-08-31T23:59:30.500Z'))).toBe(30);
    expect(secondsUntilNextUtcDay(new Date('2026-08-31T00:00:00.000Z'))).toBe(86_400);
  });

  it('guards both paid provider routes with a clear next-day message', () => {
    for (const route of ['app/api/transcribe/route.ts', 'app/api/evaluate/route.ts']) {
      const source = readFileSync(route, 'utf8');
      expect(source).toContain('consumeDailyRateLimit');
      expect(source).toContain('limit reached. It resets tomorrow.');
    }
  });

  it('keeps tutor reasoning low and rejects incomplete Gemini replies', () => {
    const providerSource = readFileSync('lib/ai/providers.ts', 'utf8');
    expect(providerSource).toContain("generation_config: { thinking_level: 'low' }");
    expect(providerSource).toContain("requireCompletedInteraction(interaction, 'tutor request')");
    expect(providerSource).not.toContain('max_output_tokens: 500');
  });
});

describe('adaptive behavior and review', () => {
  const candidates = [
    { id: 'foundation', difficulty: 'Foundation' as const, skills: ['inference'] },
    { id: 'standard', difficulty: 'Standard' as const, skills: ['inference'] },
    { id: 'advanced', difficulty: 'Advanced' as const, skills: ['inference'] },
  ];
  it('selects a harder item after mastery and an easier item after failures', () => {
    expect(selectAdaptiveQuestion(candidates, { inference: 0.9 }, 0)?.id).toBe('advanced');
    expect(selectAdaptiveQuestion(candidates, { inference: 0.1 }, 0)?.id).toBe('foundation');
  });
  it('changes the generated plan when the weakest skill changes', () => {
    const speaking = generateStudyPlan(240, ['Monday', 'Thursday'], [{ section: 'Speaking', skill: 'fluency', mastery: 0.2 }]);
    const reading = generateStudyPlan(240, ['Monday', 'Thursday'], [{ section: 'Reading', skill: 'inference', mastery: 0.2 }]);
    expect(speaking[0].focus.skill).not.toBe(reading[0].focus.skill);
  });
});

describe('content contracts', () => {
  it('restores twelve complete courses across every level and section', () => {
    expect(lessonLibrary).toHaveLength(12);
    expect(new Set(lessonLibrary.map((lesson) => lesson.level))).toEqual(new Set(['Foundation', 'Strategy', 'Advanced']));
    expect(new Set(lessonLibrary.map((lesson) => lesson.section))).toEqual(new Set(['Reading', 'Listening', 'Speaking', 'Writing']));
    for (const lesson of lessonLibrary) {
      expect(lesson.strategy.length).toBeGreaterThanOrEqual(4);
      expect(lesson.mistakes.length).toBeGreaterThanOrEqual(3);
      expect([lesson.example, lesson.guidedExercise, lesson.independentExercise, lesson.masteryCheck, lesson.summary, lesson.timingAdvice].every(Boolean)).toBe(true);
    }
  });
  it('meets every required volume with no validator errors', () => {
    expect(contentCounts).toMatchObject({ completeTheWords: 22, dailyLife: 22, academicPassage: 24, chooseResponse: 22, conversations: 20, announcements: 20, academicTalks: 25, buildSentence: 24, emails: 12, discussions: 12, listenRepeat: 34, interviews: 16, grammar: 32 });
    expect(contentCounts.vocabulary).toBeGreaterThanOrEqual(110);
    expect(validateQuestionBank(questionBank).filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(validateVocabulary(vocabulary).filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(validateGrammarDrills(grammarDrills).filter((issue) => issue.severity === 'error')).toEqual([]);
  });
  it('rejects deliberately reintroduced generated filler', () => {
    const bad = { ...questionBank[0], id: 'deliberate-filler', explanation: 'Academic meaning and usage of a generated item.' };
    expect(validateQuestionBank([...questionBank, bad]).some((issue) => issue.id === bad.id)).toBe(true);
  });
  it('has exactly one keyed order for every build-sentence task', () => {
    const items = questionBank.filter((item) => item.taskType === 'Build a Sentence');
    for (const item of items) expect(validSentenceOrdering(item.chunks ?? [], item.correctAnswer ?? '')).toBe(true);
  });
  it('keeps shared reading and listening stimuli inside the authored length ranges', () => {
    const ranges: Record<string, [number, number]> = {
      'Read an Academic Passage': [320, 420],
      'Listen to a Conversation': [240, 340],
      'Listen to an Announcement': [170, 240],
      'Listen to an Academic Talk': [330, 430],
    };
    const seen = new Set<string>();
    const invalid: string[] = [];
    for (const item of questionBank) {
      const range = ranges[item.taskType]; const stimulus = item.passage ?? item.audioScript;
      if (!range || !item.setId || !stimulus || seen.has(item.setId)) continue;
      seen.add(item.setId);
      const words = stimulus.trim().split(/\s+/).length;
      if (words < range[0] || words > range[1]) invalid.push(`${item.setId}: ${words} (expected ${range[0]}-${range[1]})`);
    }
    expect(invalid).toEqual([]);
  });
  it('uses distinct, non-overlapping item pools for the two full mocks', () => {
    const a = new Set(selectBlueprintPool(fullTest2026, questionBank).map((item) => item.id));
    const b = new Set(selectBlueprintPool(fullTestB2026, questionBank).map((item) => item.id));
    expect(a.size).toBeGreaterThan(0); expect(b.size).toBeGreaterThan(0);
    expect([...a].filter((id) => b.has(id))).toEqual([]);
  });
  it('derives the complete diagnostic item set from its blueprint modules', () => {
    const selected = selectBlueprintPool(diagnostic2026, questionBank);
    const expectedCount = diagnostic2026.sections.flatMap((section) => section.modules).reduce((sum, module) => sum + module.itemRange[0], 0);
    expect(selected).toHaveLength(expectedCount);
    for (const section of diagnostic2026.sections) {
      expect(selected.filter((item) => item.section.toLowerCase() === section.section)).toHaveLength(section.approximateItems);
    }
    expect(selected.some((item) => item.taskType === 'Build a Sentence')).toBe(true);
  });
});

describe('evidence and speech contracts', () => {
  it('rejects fabricated evidence and accepts verbatim evidence', () => {
    expect(() => assertEvidenceGrounded({ correctedPhrases: [{ original: 'invented quote' }] }, 'I prefer study there')).toThrow(AiValidationError);
    expect(() => assertEvidenceGrounded({ correctedPhrases: [{ original: 'I prefer study there' }] }, 'I prefer study there')).not.toThrow();
  });
  it('lists the exact missing words deterministically', () => {
    const result = alignWords('She asked me to text her before six o’clock', 'She asked to text before six o’clock');
    expect(result.missingWords).toEqual(['me', 'her']);
    expect(result.accuracy).toBeLessThan(1);
  });
  it('rejects structurally incomplete or out-of-range evaluations', () => {
    expect(speakingEvaluationSchema.safeParse({ estimatedSectionScore: 31 }).success).toBe(false);
    expect(writingEvaluationSchema.safeParse({ estimatedSectionScore: 25, followUpExercises: [] }).success).toBe(false);
  });
});

describe('server-supporting pure contracts', () => {
  it('loads the complete schema only from the ordered drizzle migrations', () => {
    expect(schemaInventory.files).toEqual(['0000_malus_toefl_coach.sql', '0001_learning_engine.sql']);
    expect(schemaInventory.tables).toHaveLength(26);
    expect(schemaInventory.indexes).toHaveLength(16);
    expect(migrationStatements.every((statement) => statement.sql.length > 0)).toBe(true);
  });
  it('keeps D1-incompatible PRAGMAs soft and schema I/O request-scoped', () => {
    expect(migrationStatements.filter((statement) => /^PRAGMA/i.test(statement.sql))).toHaveLength(4);

    const databaseSource = readFileSync('lib/server/database.ts', 'utf8');
    expect(databaseSource).not.toMatch(/^\s*await\s+ensureSchema\(/m);

    for (const routePath of globSync('app/api/**/route.ts')) {
      const routeSource = readFileSync(routePath, 'utf8');
      for (const match of routeSource.matchAll(/export async function (?:GET|POST|PUT|PATCH|DELETE)\([^)]*\)\s*\{\s*([^\r\n]+)/g)) {
        expect(match[1].trim(), routePath).toBe('await ensureDatabaseSchema();');
      }
    }
  });
  it('returns after one sentinel query when the schema is already present', async () => {
    vi.resetModules();
    const { ensureSchema, schemaSentinel: sentinel } = await import('@/lib/server/schema');
    const prepared: string[] = [];
    const database = {
      prepare(sql: string) {
        prepared.push(sql);
        return {
          bind() { return this; },
          first: async () => ({ ready: 1 }),
        };
      },
      batch: async () => { throw new Error('batch must not run on the sentinel path'); },
    } as unknown as D1Database;

    await ensureSchema(database);
    expect(prepared).toEqual([sentinel.query]);
  });
  it('batches column inspection and migration application before table verification', async () => {
    vi.resetModules();
    const schema = await import('@/lib/server/schema');
    const prepared: string[] = [];
    const batches: string[][] = [];
    let verificationRan = false;
    const database = {
      prepare(sql: string) {
        prepared.push(sql);
        return {
          sql,
          bind() { return this; },
          first: async () => null,
          all: async () => {
            verificationRan = true;
            return { results: schema.schemaInventory.tables.map((name) => ({ name })) };
          },
        };
      },
      batch: async (statements: Array<{ sql: string }>) => {
        batches.push(statements.map((statement) => statement.sql));
        return statements.map(() => ({ results: [] }));
      },
    } as unknown as D1Database;

    await schema.ensureSchema(database);
    expect(prepared[0]).toBe(schema.schemaSentinel.query);
    expect(batches).toHaveLength(2);
    expect(batches[0].every((sql) => /^PRAGMA table_info/i.test(sql))).toBe(true);
    expect(batches[1]).toHaveLength(schema.migrationStatements.filter((statement) => !/^PRAGMA/i.test(statement.sql)).length);
    expect(verificationRan).toBe(true);
  });
  it('expires timers and changes warnings as time falls', () => {
    expect(tickTimer({ remainingSeconds: 1, running: true, expired: false }, 2)).toEqual({ remainingSeconds: 0, running: false, expired: true });
    expect(timerWarning(300)).not.toBe(timerWarning(60));
    expect(elapsedSecondsSince(0, 10_000)).toBe(0);
    expect(elapsedSecondsSince(1_000, 11_000)).toBe(10);
    expect(elapsedSecondsSince(1_000, 10_000_000)).toBe(7_200);
  });
  it('turns internal skill identifiers into student-facing labels', () => {
    expect(formatSkillLabel('r_main_idea')).toBe('Main Idea');
    expect(formatSkillLabel('l_response_intent')).toBe('Response Intent');
    expect(formatSkillLabel('w_email_task')).toBe('Email Task');
    expect(formatSkillLabel('s_word_accuracy')).toBe('Word Accuracy');
  });
  it('enforces strict actions and owner isolation', () => {
    expect(isActionAllowed('reRecord', true)).toBe(false); expect(isActionAllowed('reRecord', false)).toBe(true);
    expect(canAccessRecording('student-a', 'student-a')).toBe(true); expect(canAccessRecording('student-a', 'student-b')).toBe(false);
  });
  it('recovers the newest autosave and merges partial profile saves', () => {
    expect(recoverAutosave({ savedAt: '2026-08-26T10:00:00Z', value: 'local' }, { savedAt: '2026-08-26T09:00:00Z', value: 'remote' })?.value).toBe('local');
    expect(mergeProfileState({ targetScore: 88, weeklyHours: 8 }, { largerText: true })).toEqual({ targetScore: 88, weeklyHours: 8, largerText: true });
  });
  it('rotates to the least-used item and then the oldest item', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(selectRotatingItem(items, { a: { attempts: 1, lastSeenAt: '2026-08-26T10:00:00Z' } })?.id).toBe('b');
    expect(selectRotatingItem(items, {
      a: { attempts: 1, lastSeenAt: '2026-08-26T10:00:00Z' },
      b: { attempts: 1, lastSeenAt: '2026-08-26T08:00:00Z' },
      c: { attempts: 1, lastSeenAt: '2026-08-26T09:00:00Z' },
    })?.id).toBe('b');
  });
});
