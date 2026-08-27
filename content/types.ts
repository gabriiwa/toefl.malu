export type Section = 'Reading' | 'Listening' | 'Writing' | 'Speaking';
export type Difficulty = 'Foundation' | 'Standard' | 'Advanced';
export type QuestionOption = { id: string; text: string };

export type Question = {
  id: string;
  section: Section;
  taskType: string;
  setId?: string;
  setOrder?: number;
  difficulty: Difficulty;
  topic: string;
  prompt: string;
  passage?: string;
  audioScript?: string;
  template?: string;
  chunks?: string[];
  options?: QuestionOption[];
  correctAnswer?: string;
  explanation: string;
  distractorExplanations?: Record<string, string>;
  rubric?: string[];
  requiredPoints?: string[];
  skills: string[];
  estimatedSeconds: number;
  version: number;
  reviewStatus: 'reviewed';
};

export type VocabularyItem = {
  id: string;
  lemma: string;
  definition: string;
  example: string;
  collocations: string[];
  topic: string;
  difficulty: Difficulty;
};

export type GrammarDrill = {
  id: string;
  focus: string;
  sentence: string;
  prompt: string;
  options: QuestionOption[];
  correctAnswer: string;
  explanation: string;
};
