import { completeTheWords } from './complete-the-words';
import { readDailyLife } from './read-daily-life';
import { academicPassageQuestions } from './academic-passages';
import { listenChooseResponse } from './listen-choose-response';
import { listenConversations } from './listen-conversations';
import { listenAnnouncements } from './listen-announcements';
import { listenAcademicTalks } from './listen-academic-talks';
import { buildSentences } from './build-sentences';
import { emailQuestions } from './email-prompts';
import { discussionQuestions } from './academic-discussions';
import { listenRepeatQuestions, interviewQuestions } from './speaking-tasks';
import { vocabulary } from './vocabulary';
import { grammarDrills } from './grammar-drills';
import type { Question } from './types';

export const questionBank: Question[] = [
  ...completeTheWords, ...readDailyLife, ...academicPassageQuestions,
  ...listenChooseResponse, ...listenConversations, ...listenAnnouncements, ...listenAcademicTalks,
  ...buildSentences, ...emailQuestions, ...discussionQuestions, ...listenRepeatQuestions, ...interviewQuestions,
];

export { vocabulary, grammarDrills };
export type { Question, VocabularyItem, GrammarDrill } from './types';

export const contentCounts = {
  questions: questionBank.length,
  completeTheWords: completeTheWords.length,
  dailyLife: readDailyLife.length,
  academicPassage: academicPassageQuestions.length,
  chooseResponse: listenChooseResponse.length,
  conversations: listenConversations.length,
  announcements: listenAnnouncements.length,
  academicTalks: listenAcademicTalks.length,
  buildSentence: buildSentences.length,
  emails: emailQuestions.length,
  discussions: discussionQuestions.length,
  listenRepeat: listenRepeatQuestions.length,
  interviews: interviewQuestions.length,
  vocabulary: vocabulary.length,
  grammar: grammarDrills.length,
};

export function getQuestionById(id: string): Question | undefined {
  return questionBank.find((question) => question.id === id);
}

export function publicQuestion(question: Question) {
  const safe = { ...question } as Partial<Question>;
  delete safe.correctAnswer;
  delete safe.distractorExplanations;
  delete safe.explanation;
  return safe;
}
