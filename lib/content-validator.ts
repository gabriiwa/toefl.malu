import type { SeedQuestion } from '@/content/seed';

export type ContentIssue = { id: string; severity: 'error' | 'warning'; message: string };
export function validateQuestionBank(questions: SeedQuestion[]): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const prompts = new Map<string, string>();
  for (const question of questions) {
    if (!question.correctAnswer) issues.push({ id: question.id, severity: 'error', message: 'Missing answer' });
    if (question.estimatedSeconds <= 0 || question.estimatedSeconds > 1800) issues.push({ id: question.id, severity: 'error', message: 'Invalid timing' });
    if (!question.rubric?.length && (question.section === 'Writing' || question.section === 'Speaking')) issues.push({ id: question.id, severity: 'error', message: 'Missing rubric' });
    if (question.audioScript && question.audioScript.trim().length < 10) issues.push({ id: question.id, severity: 'warning', message: 'Broken or incomplete audio script' });
    if (question.options && new Set(question.options.map((option) => option.toLowerCase())).size !== question.options.length) issues.push({ id: question.id, severity: 'error', message: 'Duplicate or ambiguous answer choices' });
    const normalized = `${question.taskType}:${question.prompt}`.toLowerCase();
    if (prompts.has(normalized)) issues.push({ id: question.id, severity: 'warning', message: `Duplicate prompt content with ${prompts.get(normalized)}` });
    else prompts.set(normalized, question.id);
  }
  return issues;
}
