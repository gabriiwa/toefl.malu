import { describe, expect, it } from 'vitest';
import { confidenceRange, rawAccuracyToSectionScore, totalScore, validateTarget } from '@/lib/scoring';
import { selectAdaptiveQuestion } from '@/lib/adaptive';
import { generateStudyPlan } from '@/lib/study-plan';
import { scheduleReview } from '@/lib/spaced-repetition';
import { tickTimer, timerWarning } from '@/lib/timer';
import { canAccessRecording, isActionAllowed, recoverAutosave } from '@/lib/simulation';
import { speakingEvaluationSchema, writingEvaluationSchema } from '@/lib/ai/schemas';
import { contentCounts, questionBank } from '@/content/seed';
import { validateQuestionBank } from '@/lib/content-validator';
import { mergeProfileState } from '@/lib/profile-state';

describe('profile persistence', () => {
  it('merges partial saves without erasing earlier fields', () => {
    expect(mergeProfileState({ targetScore: 112, weeklyHours: 8 }, { largerText: true }))
      .toEqual({ targetScore: 112, weeklyHours: 8, largerText: true });
  });
});

describe('score calculations', () => {
  it('keeps every score on the 0–120 system', () => {
    expect(rawAccuracyToSectionScore(1)).toBe(30); expect(rawAccuracyToSectionScore(-1)).toBe(0);
    expect(totalScore({ reading: 27, listening: 28, speaking: 25, writing: 26 })).toBe(106);
    expect(confidenceRange(106, 40)).toEqual([102, 110]);
  });
  it('explains the unsupported 125 target', () => expect(validateTarget(125).message).toContain('maximum supported TOEFL score is 120'));
});

describe('timers and strict simulation', () => {
  it('expires at zero without going negative', () => expect(tickTimer({ remainingSeconds: 1, running: true, expired: false }, 2)).toEqual({ remainingSeconds: 0, running: false, expired: true }));
  it('raises accessible warnings', () => { expect(timerWarning(300)).toBe('five-minutes'); expect(timerWarning(60)).toBe('one-minute'); });
  it('blocks help, pausing, and re-recording in strict mode', () => { expect(isActionAllowed('reRecord', true)).toBe(false); expect(isActionAllowed('pause', true)).toBe(false); expect(isActionAllowed('pause', true, true)).toBe(true); expect(isActionAllowed('showExplanation', true)).toBe(false); });
});

describe('adaptation and planning', () => {
  it('selects a standard missed question for mid-level mastery', () => {
    const result = selectAdaptiveQuestion([{ id: 'a', difficulty: 'Foundation', skills: ['inference'] }, { id: 'b', difficulty: 'Standard', skills: ['inference'], previouslyMissed: true }], { inference: 0.55 }, 0);
    expect(result?.id).toBe('b');
  });
  it('allocates every preferred day and starts with the weakest skill', () => {
    const result = generateStudyPlan(240, ['Monday','Thursday'], [{ section: 'Speaking', skill: 'fluency', mastery: 0.3 }, { section: 'Reading', skill: 'detail', mastery: 0.7 }]);
    expect(result).toHaveLength(2); expect(result[0].focus.skill).toBe('fluency'); expect(result[0].minutes).toBe(120);
  });
  it('resets a failed spaced repetition item', () => expect(scheduleReview(2, 3, 12, 2.5, new Date('2026-08-26T00:00:00Z'))).toMatchObject({ repetitions: 0, intervalDays: 1 }));
});

describe('recovery, isolation, content, and AI contracts', () => {
  it('recovers the newest autosave', () => expect(recoverAutosave({ savedAt: '2026-08-26T10:00:00Z', value: 'local' }, { savedAt: '2026-08-26T09:00:00Z', value: 'remote' })?.value).toBe('local'));
  it('isolates recording access by owner', () => { expect(canAccessRecording('student-a','student-a')).toBe(true); expect(canAccessRecording('student-a','student-b')).toBe(false); });
  it('meets content scale and validator requirements', () => { expect(contentCounts.questions).toBeGreaterThanOrEqual(240); expect(contentCounts.vocabulary).toBeGreaterThanOrEqual(100); expect(contentCounts.grammar).toBeGreaterThanOrEqual(30); expect(validateQuestionBank(questionBank).filter((issue) => issue.severity === 'error')).toEqual([]); });
  it('rejects out-of-range AI scores and incomplete writing follow-ups', () => {
    expect(speakingEvaluationSchema.safeParse({ estimatedSectionScore: 31 }).success).toBe(false);
    expect(writingEvaluationSchema.safeParse({ estimatedSectionScore: 25, followUpExercises: [] }).success).toBe(false);
  });
});
