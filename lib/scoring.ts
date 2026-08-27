export type SectionScores = { reading: number | null; listening: number | null; speaking: number | null; writing: number | null };
export type ScoreEvidence = {
  section: keyof SectionScores;
  correct: number;
  attempts: number;
  evaluationScore?: number | null;
  evaluationCount?: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));
export function rawAccuracyToSectionScore(accuracy: number, difficultyAdjustment = 0): number {
  const bounded = Math.min(1, Math.max(0, accuracy));
  return clamp(30 * Math.pow(bounded, 0.82) + difficultyAdjustment, 0, 30);
}
export function totalScore(scores: SectionScores): number | null {
  const values = [scores.reading, scores.listening, scores.speaking, scores.writing];
  const completeScores = values.filter((score): score is number => score !== null);
  if (completeScores.length !== values.length) return null;
  return completeScores.reduce((sum, score) => sum + clamp(score, 0, 30), 0);
}
export function sectionConfidence(score: number, evidenceCount: number): [number, number] {
  const margin = evidenceCount >= 20 ? 2 : evidenceCount >= 8 ? 3 : evidenceCount >= 3 ? 5 : 7;
  return [clamp(score - margin, 0, 30), clamp(score + margin, 0, 30)];
}

export function totalConfidence(score: number, evidenceCount: number): [number, number] {
  const margin = evidenceCount >= 80 ? 4 : evidenceCount >= 30 ? 7 : evidenceCount >= 12 ? 12 : 20;
  return [clamp(score - margin, 0, 120), clamp(score + margin, 0, 120)];
}

/** @deprecated Use sectionConfidence or totalConfidence so the scale is explicit. */
export function confidenceRange(score: number, evidenceCount: number, maximum = 120): [number, number] {
  return maximum === 30 ? sectionConfidence(score, evidenceCount) : totalConfidence(score, evidenceCount);
}

export function predictedSections(evidence: ScoreEvidence[]): SectionScores {
  const result: SectionScores = { reading: null, listening: null, speaking: null, writing: null };
  for (const section of Object.keys(result) as Array<keyof SectionScores>) {
    const rows = evidence.filter((item) => item.section === section);
    const attempts = rows.reduce((sum, item) => sum + item.attempts, 0);
    const correct = rows.reduce((sum, item) => sum + item.correct, 0);
    const evaluationCount = rows.reduce((sum, item) => sum + (item.evaluationCount ?? 0), 0);
    const evaluationTotal = rows.reduce((sum, item) => sum + (item.evaluationScore ?? 0) * (item.evaluationCount ?? 0), 0);
    const objectiveAccuracy = attempts > 0 ? correct / attempts : null;
    const evaluatedAccuracy = evaluationCount > 0 ? evaluationTotal / evaluationCount / 30 : null;
    const combined = objectiveAccuracy === null
      ? evaluatedAccuracy
      : evaluatedAccuracy === null
        ? objectiveAccuracy
        : (objectiveAccuracy * attempts + evaluatedAccuracy * evaluationCount) / (attempts + evaluationCount);
    result[section] = combined === null ? null : rawAccuracyToSectionScore(combined);
  }
  return result;
}
export function validateTarget(target: number): { valid: boolean; message?: string } {
  if (target > 120) return { valid: false, message: 'The maximum supported TOEFL score is 120. Change your target to 120, or confirm whether you are preparing for a different English exam.' };
  if (!Number.isInteger(target) || target < 0 || target > 120) return { valid: false, message: 'Enter a whole-number target from 0 to 120.' };
  return { valid: true };
}
