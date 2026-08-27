import type { GrammarDrill, Question, VocabularyItem } from '@/content/types';

export type ContentIssue = { id: string; severity: 'error' | 'warning'; message: string };
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const forbiddenTemplate = /academic meaning and usage of|scenario \d+|this detail is not present|this is incorrect/i;

function similarity(left: string, right: string): number {
  const a = new Set(normalize(left).split(' ').filter(Boolean));
  const b = new Set(normalize(right).split(' ').filter(Boolean));
  const intersection = [...a].filter((token) => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 1 : intersection / union;
}

export function validSentenceOrdering(chunks: string[], answer: string): boolean {
  const joined = normalize(chunks.join(' '));
  return joined === normalize(answer) && new Set(chunks.map(normalize)).size === chunks.length;
}

export function validateQuestionBank(questions: Question[]): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const ids = new Set<string>();
  const stimuli = new Map<string, string>();
  const explanations = new Map<string, string>();
  const answersByTask = new Map<string, Set<string>>();

  for (const question of questions) {
    if (ids.has(question.id)) issues.push({ id: question.id, severity: 'error', message: 'Duplicate question id' });
    ids.add(question.id);
    if (question.estimatedSeconds <= 0 || question.estimatedSeconds > 1_800) issues.push({ id: question.id, severity: 'error', message: 'Invalid timing' });
    if (forbiddenTemplate.test(`${question.prompt} ${question.explanation} ${question.passage ?? ''}`)) issues.push({ id: question.id, severity: 'error', message: 'Generated filler pattern detected' });
    if ((question.section === 'Writing' || question.section === 'Speaking') && !question.rubric?.length && !question.options?.length && !question.chunks?.length && !question.correctAnswer) issues.push({ id: question.id, severity: 'error', message: 'Missing constructed-response rubric' });

    const stimulus = question.passage ?? question.audioScript;
    if (stimulus && question.setId) {
      const key = normalize(stimulus);
      const existing = stimuli.get(key);
      if (existing && existing !== question.setId) issues.push({ id: question.id, severity: 'error', message: `Stimulus duplicated across ${existing} and ${question.setId}` });
      else stimuli.set(key, question.setId);
    }

    if (question.options?.length) {
      if (question.options.length !== 4) issues.push({ id: question.id, severity: 'error', message: 'Objective item must have four options' });
      if (!question.correctAnswer || !question.options.some((option) => option.id === question.correctAnswer)) issues.push({ id: question.id, severity: 'error', message: 'Objective item has no defensible keyed answer' });
      for (let i = 0; i < question.options.length; i += 1) for (let j = i + 1; j < question.options.length; j += 1) {
        if (similarity(question.options[i].text, question.options[j].text) >= 0.82) issues.push({ id: question.id, severity: 'error', message: 'Near-identical options within item' });
      }
      const answers = answersByTask.get(question.taskType) ?? new Set<string>();
      if (question.correctAnswer) answers.add(normalize(question.correctAnswer));
      answersByTask.set(question.taskType, answers);
      for (const option of question.options) {
        if (option.id === question.correctAnswer) continue;
        const explanation = question.distractorExplanations?.[option.id]?.trim() ?? '';
        if (explanation.length < 20) issues.push({ id: question.id, severity: 'error', message: `Distractor ${option.id} lacks a specific explanation` });
        const key = normalize(explanation);
        const existing = explanations.get(key);
        if (key && existing && existing !== question.id) issues.push({ id: question.id, severity: 'error', message: `Distractor explanation duplicates ${existing}` });
        else if (key) explanations.set(key, question.id);
      }
    } else if (question.correctAnswer) {
      const answers = answersByTask.get(question.taskType) ?? new Set<string>();
      answers.add(normalize(question.correctAnswer));
      answersByTask.set(question.taskType, answers);
    }

    if (question.chunks && question.correctAnswer && !validSentenceOrdering(question.chunks, question.correctAnswer)) issues.push({ id: question.id, severity: 'error', message: 'Build-a-Sentence chunks do not produce exactly the keyed ordering' });
  }

  for (const [taskType, answers] of answersByTask) {
    const count = questions.filter((question) => question.taskType === taskType && question.correctAnswer).length;
    if (count >= 4 && answers.size < 4) issues.push({ id: taskType, severity: 'error', message: 'Fewer than four distinct correct answers in task type' });
  }
  return issues;
}

export function validateVocabulary(items: VocabularyItem[]): ContentIssue[] {
  return items.flatMap((item) => {
    const issues: ContentIssue[] = [];
    if (item.definition.length < 24 || forbiddenTemplate.test(item.definition)) issues.push({ id: item.id, severity: 'error', message: 'Vocabulary definition is not substantive' });
    if (item.example.trim().length < 30 || forbiddenTemplate.test(item.example)) issues.push({ id: item.id, severity: 'error', message: 'Vocabulary example is not substantive' });
    if (item.collocations.length < 2) issues.push({ id: item.id, severity: 'error', message: 'Vocabulary item needs two collocations' });
    return issues;
  });
}

export function validateGrammarDrills(items: GrammarDrill[]): ContentIssue[] {
  return items.flatMap((item) => {
    const issues: ContentIssue[] = [];
    if (item.options.length !== 4 || !item.options.some((option) => option.id === item.correctAnswer)) issues.push({ id: item.id, severity: 'error', message: 'Grammar drill must have four choices and one key' });
    if (item.explanation.length < 24) issues.push({ id: item.id, severity: 'error', message: 'Grammar explanation is too short' });
    return issues;
  });
}
