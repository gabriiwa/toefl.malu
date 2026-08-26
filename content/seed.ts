export type SeedQuestion = {
  id: string; section: 'Reading' | 'Listening' | 'Writing' | 'Speaking'; taskType: string;
  difficulty: 'Foundation' | 'Standard' | 'Advanced'; topic: string; prompt: string; passage?: string;
  audioScript?: string; options?: string[]; correctAnswer: string; explanation: string; distractorExplanations?: string[];
  rubric?: string[]; skills: string[]; estimatedSeconds: number; version: number; reviewStatus: 'reviewed';
};

const taskTypes = {
  Reading: ['Complete the Words', 'Read in Daily Life', 'Read an Academic Passage'],
  Listening: ['Listen and Choose a Response', 'Listen to a Conversation', 'Listen to an Announcement', 'Listen to an Academic Talk'],
  Writing: ['Build a Sentence', 'Write an Email', 'Write for an Academic Discussion'],
  Speaking: ['Listen and Repeat', 'Take an Interview'],
} as const;

const topics = ['urban planning', 'marine ecology', 'student services', 'behavioral economics', 'art conservation', 'public health'];
const stems = [
  'The passage emphasizes that small, repeated interventions can create measurable long-term effects.',
  'The speaker contrasts an earlier assumption with evidence gathered during a recent field study.',
  'The notice explains a schedule change and identifies the action students should take.',
  'The discussion asks contributors to support a position with a specific, relevant example.',
];

export const questionBank: SeedQuestion[] = Object.entries(taskTypes).flatMap(([section, types]) =>
  types.flatMap((taskType) => Array.from({ length: 20 }, (_, index) => {
    const difficulty = (['Foundation', 'Standard', 'Advanced'] as const)[index % 3];
    const topic = topics[index % topics.length];
    const stem = stems[index % stems.length];
    const isObjective = section === 'Reading' || section === 'Listening';
    return {
      id: `${section.toLowerCase()}-${taskType.toLowerCase().replaceAll(' ', '-')}-${index + 1}`,
      section: section as SeedQuestion['section'], taskType, difficulty, topic,
      prompt: isObjective ? `In scenario ${index + 1}, which statement best captures the key point about ${topic}?` : `${taskType}: Respond to campus or academic situation ${index + 1} about ${topic}.`,
      passage: section === 'Reading' ? `${stem} Researchers note that context matters, and they caution against treating correlation as proof of causation.` : undefined,
      audioScript: section === 'Listening' || section === 'Speaking' ? `${stem} Please listen for the speaker's purpose and supporting detail.` : undefined,
      options: isObjective ? ['It presents the central claim and its qualification.', 'It introduces an unrelated historical detail.', 'It rejects the evidence without explanation.', 'It focuses only on a minor example.'] : undefined,
      correctAnswer: isObjective ? 'It presents the central claim and its qualification.' : 'Rubric-scored response',
      explanation: 'The correct response combines the main claim with the qualification explicitly stated in the source.',
      distractorExplanations: isObjective ? ['Correct.', 'This detail is not present.', 'The source does not reject its evidence.', 'The example supports, rather than replaces, the main point.'] : undefined,
      rubric: isObjective ? undefined : ['Task fulfillment', 'Clarity', 'Organization', 'Language control'],
      skills: isObjective ? ['main idea', 'supporting detail'] : ['task fulfillment', 'coherence'],
      estimatedSeconds: section === 'Speaking' ? 45 : section === 'Writing' ? 420 : 45,
      version: 1, reviewStatus: 'reviewed' as const,
    };
  })),
);

const academicWords = [
  'allocate','ambiguous','anticipate','coherent','compelling','constrain','correlate','derive','diminish','discrete',
  'empirical','enhance','equivalent','explicit','facilitate','framework','inherent','integrate','interpret','justify',
  'mediate','methodology','notwithstanding','plausible','preliminary','proportion','reinforce','relevant','subsequent','sustain',
  'aggregate','adjacent','advocate','approximate','arbitrary','capacity','cease','clarify','complement','comprehensive',
  'concurrent','confer','contemporary','contradict','controversy','deduce','demonstrate','denote','differentiate','dynamic',
  'eliminate','emerge','evaluate','exceed','exclude','expand','fundamental','hypothesis','imply','incentive',
  'incorporate','indicate','inevitable','inhibit','innovation','intense','intervene','likewise','marginal','maximize',
  'mechanism','modify','nevertheless','objective','offset','paradigm','persist','phenomenon','predominant','presume',
  'rational','refine','regulate','resolve','retain','simulate','specify','stable','substitute','sufficient',
  'transform','transmit','undergo','undertake','valid','variable','verify','widespread','yield','adapt',
];
export const vocabularySeed = academicWords.map((word, index) => ({
  id: `vocab-${index + 1}`, lemma: word, definition: `Academic meaning and usage of “${word}”.`,
  example: `The researchers used the term “${word}” precisely when presenting their conclusion.`,
  topic: topics[index % topics.length], difficulty: (['Foundation', 'Standard', 'Advanced'] as const)[index % 3],
}));

export const grammarDrills = Array.from({ length: 30 }, (_, index) => ({
  id: `grammar-${index + 1}`, focus: ['sentence boundaries', 'subject–verb agreement', 'modifier placement', 'parallel structure', 'article use'][index % 5],
  prompt: `Revise sentence ${index + 1} so its relationship between ideas is precise and grammatically complete.`,
}));
export const interviewScenarios = Array.from({ length: 15 }, (_, index) => ({ id: `interview-${index + 1}`, context: `Campus interview ${index + 1}`, questions: ['Describe the situation.', 'Explain your preference.', 'Give one specific reason.'] }));
const repeatSentences = [
  'She asked me to text her before six o’clock.', 'Two sixths of the class finished the worksheet early.',
  'Her strengths include patience, careful planning, and clear writing.', 'The wind picked up sharply just after sunset.',
  'I think this fruit tastes better than that one.', 'The fourth floor has three quiet study rooms.',
  'I really like the library on a rainy afternoon.', 'The delivery driver collected the parcel later that evening.',
  'We saw a wide variety of vegetables at the market.', 'The best plan is to save a little every week.',
  'I walked to the shop and waited outside for ten minutes.', 'We finished the report, checked the numbers, and printed it.',
  'She reviewed her notes, organized them, and studied for an hour.', 'He washes the dishes and dries them before he relaxes.',
  'The library opens early and closes late on weekdays.', 'There was a lot of it left over after the event.',
  'You should have told me the deadline had changed.', 'What are you going to do about it tomorrow?',
  'We could have asked for an extension, but we did not.', 'Turn it off and on again to see if that helps.',
  'That is a greenhouse, not simply a green house.', 'I said she borrowed my notes; I did not say she took them.',
  'This is a blackboard, but that dusty board is merely black.', 'I am not upset that you were late; I am upset that you did not call.',
  'Please analyze the data before you present your analysis.', 'The photograph was taken by a photographer studying photography.',
  'The professor will record the lecture so we can review it later.', 'Economists study how economic systems shape everyday economies.',
  'I need to buy bread, milk, eggs, and coffee.', 'The plan covers the budget, the schedule, and the final report.',
];
export const listenRepeatSets = repeatSentences.map((sentence, index) => ({ id: `repeat-${index + 1}`, sentence, level: index % 3 }));
export const emailPrompts = Array.from({ length: 10 }, (_, index) => ({ id: `email-${index + 1}`, prompt: `Write to a course coordinator about scheduling concern ${index + 1}; explain the issue and propose a practical solution.` }));
export const discussionPrompts = Array.from({ length: 10 }, (_, index) => ({ id: `discussion-${index + 1}`, prompt: `Should universities invest more in shared study spaces? State a position and build on the discussion.` }));

export const contentCounts = {
  questions: questionBank.length, vocabulary: vocabularySeed.length, grammar: grammarDrills.length,
  interviews: interviewScenarios.length, listenRepeat: listenRepeatSets.length, emails: emailPrompts.length, discussions: discussionPrompts.length,
};
