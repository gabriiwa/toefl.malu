import type { Question } from './types';

const rows = [
  ['ctw-01','Researchers must account for local conditions before gen_______ their findings.','generalizing','r_vocabulary'],
  ['ctw-02','The committee reached a con______ only after reviewing the new evidence.','consensus','r_vocabulary'],
  ['ctw-03','A brief power interruption dis______ the laboratory experiment.','disrupted','r_context'],
  ['ctw-04','The wetland provides an important hab____ for migrating birds.','habitat','r_vocabulary'],
  ['ctw-05','The policy was intended to fac_______ collaboration across departments.','facilitate','r_context'],
  ['ctw-06','The two samples were nearly iden____ in chemical composition.','identical','r_vocabulary'],
  ['ctw-07','Students may post____ the appointment without paying a fee.','postpone','r_context'],
  ['ctw-08','The survey revealed a gradual dec____ in daily bus ridership.','decline','r_data'],
  ['ctw-09','The curator used soft light to pre_____ the fragile manuscript.','preserve','r_context'],
  ['ctw-10','The new evidence con_______ the researcher’s original hypothesis.','contradicted','r_vocabulary'],
  ['ctw-11','Solar panels can gen_____ electricity without direct emissions.','generate','r_context'],
  ['ctw-12','The instructions are deli_______ vague so that teams can propose different methods.','deliberately','r_tone'],
  ['ctw-13','The professor asked the class to dis________ between correlation and causation.','distinguish','r_vocabulary'],
  ['ctw-14','Tree roots sta______ the soil along the riverbank.','stabilize','r_context'],
  ['ctw-15','The museum acquired the sculpture through a pri____ donation.','private','r_context'],
  ['ctw-16','The results were con_______ across all three trials.','consistent','r_data'],
  ['ctw-17','The city plans to con____ several vacant lots into public gardens.','convert','r_context'],
  ['ctw-18','Because the sample was small, the conclusion remains preli______.','preliminary','r_inference'],
  ['ctw-19','The revised schedule allo_____ more time for peer feedback.','allocates','r_context'],
  ['ctw-20','A transparent coating pro_____ the metal from moisture.','protects','r_context'],
  ['ctw-21','The speaker used a familiar example to cla____ an abstract concept.','clarify','r_purpose'],
  ['ctw-22','The second study rep_______ the pattern found in the first.','replicated','r_data'],
] as const;

export const completeTheWords: Question[] = rows.map(([id, template, answer, skill], index) => ({
  id, section: 'Reading', taskType: 'Complete the Words', difficulty: index % 3 === 0 ? 'Advanced' : index % 3 === 1 ? 'Standard' : 'Foundation',
  topic: 'academic vocabulary in context', prompt: 'Complete the missing word.', template, correctAnswer: answer,
  explanation: `The surrounding grammar and meaning require “${answer}”.`, skills: [skill], estimatedSeconds: 35, version: 1, reviewStatus: 'reviewed',
}));
