export function scheduleReview(quality: number, repetitions: number, intervalDays: number, easeFactor: number, from = new Date()) {
  const q = Math.min(5, Math.max(0, quality));
  const nextRepetitions = q < 3 ? 0 : repetitions + 1;
  const nextInterval = q < 3 ? 1 : nextRepetitions === 1 ? 1 : nextRepetitions === 2 ? 6 : Math.max(1, Math.round(intervalDays * easeFactor));
  const nextEase = Math.max(1.3, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const due = new Date(from); due.setUTCDate(due.getUTCDate() + nextInterval);
  return { repetitions: nextRepetitions, intervalDays: nextInterval, easeFactor: Number(nextEase.toFixed(2)), dueAt: due.toISOString() };
}
