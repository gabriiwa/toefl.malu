export type SectionScores = { reading: number; listening: number; speaking: number; writing: number };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));
export function rawAccuracyToSectionScore(accuracy: number, difficultyAdjustment = 0): number {
  const bounded = Math.min(1, Math.max(0, accuracy));
  return clamp(30 * Math.pow(bounded, 0.82) + difficultyAdjustment, 0, 30);
}
export function totalScore(scores: SectionScores): number {
  return clamp(scores.reading, 0, 30) + clamp(scores.listening, 0, 30) + clamp(scores.speaking, 0, 30) + clamp(scores.writing, 0, 30);
}
export function confidenceRange(score: number, evidenceCount: number): [number, number] {
  const margin = evidenceCount >= 80 ? 3 : evidenceCount >= 30 ? 4 : 6;
  return [clamp(score - margin, 0, 120), clamp(score + margin, 0, 120)];
}
export function validateTarget(target: number): { valid: boolean; message?: string } {
  if (target === 125) return { valid: false, message: 'The maximum supported TOEFL score is 120. Change your target to 120, or confirm whether you are preparing for a different English exam.' };
  if (!Number.isInteger(target) || target < 0 || target > 120) return { valid: false, message: 'Enter a whole-number target from 0 to 120.' };
  return { valid: true };
}
