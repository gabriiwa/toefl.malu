import type { Question } from './types';

const rows=[
 ['bs-01',['Although the sample was small,','the pattern','appeared consistently','in all three trials.'],'Although the sample was small, the pattern appeared consistently in all three trials.','w_subordination'],
 ['bs-02',['The adviser','recommended that Maya','visit the support center','before withdrawing.'],'The adviser recommended that Maya visit the support center before withdrawing.','w_verb_pattern'],
 ['bs-03',['Not only did the roof reflect sunlight,','but it also','reduced cooling costs','during the summer.'],'Not only did the roof reflect sunlight, but it also reduced cooling costs during the summer.','w_parallelism'],
 ['bs-04',['The archive will remain open','until eight,','provided that','students reserve a seat.'],'The archive will remain open until eight, provided that students reserve a seat.','w_condition'],
 ['bs-05',['Researchers cannot determine causation','merely because','two variables','change together.'],'Researchers cannot determine causation merely because two variables change together.','w_logic'],
 ['bs-06',['After the storm had passed,','maintenance staff','inspected the roof','for hidden damage.'],'After the storm had passed, maintenance staff inspected the roof for hidden damage.','w_tense'],
 ['bs-07',['The exhibition captions','should provide context','that visitors','cannot infer from the image.'],'The exhibition captions should provide context that visitors cannot infer from the image.','w_relative_clause'],
 ['bs-08',['Neither the original survey','nor the forum responses','represented','a random sample.'],'Neither the original survey nor the forum responses represented a random sample.','w_agreement'],
 ['bs-09',['By planting trees near sidewalks,','the city can reduce','the heat exposure','experienced by pedestrians.'],'By planting trees near sidewalks, the city can reduce the heat exposure experienced by pedestrians.','w_modifier'],
 ['bs-10',['The pigment was less expensive','than ultramarine,','yet it required','a different technique.'],'The pigment was less expensive than ultramarine, yet it required a different technique.','w_coordination'],
 ['bs-11',['Students who need step-free boarding','must contact transportation services','by noon','on Friday.'],'Students who need step-free boarding must contact transportation services by noon on Friday.','w_relative_clause'],
 ['bs-12',['Because the tide had covered the roots,','gas exchange','temporarily became','less efficient.'],'Because the tide had covered the roots, gas exchange temporarily became less efficient.','w_cause'],
 ['bs-13',['The professor asked','whether the evidence','supported the claim','or merely accompanied it.'],'The professor asked whether the evidence supported the claim or merely accompanied it.','w_embedded_question'],
 ['bs-14',['Having completed the safety module,','the students were permitted','to handle','the laboratory samples.'],'Having completed the safety module, the students were permitted to handle the laboratory samples.','w_participle'],
 ['bs-15',['The more users joined the platform,','the more attractive','it became','to software developers.'],'The more users joined the platform, the more attractive it became to software developers.','w_comparison'],
 ['bs-16',['If the cloudiness continues,','residents should report it','through the portal','rather than the emergency line.'],'If the cloudiness continues, residents should report it through the portal rather than the emergency line.','w_condition'],
 ['bs-17',['What the witness remembered','was accurate,','but where the detail came from','was not.'],'What the witness remembered was accurate, but where the detail came from was not.','w_noun_clause'],
 ['bs-18',['Only after the document was replaced','did the application','become ready','for review.'],'Only after the document was replaced did the application become ready for review.','w_inversion'],
 ['bs-19',['The workshop is intended for beginners','who are comfortable','opening and sorting','a data table.'],'The workshop is intended for beginners who are comfortable opening and sorting a data table.','w_relative_clause'],
 ['bs-20',['Rather than excluding visitors,','the policy concentrates traffic','on routes','that can tolerate it.'],'Rather than excluding visitors, the policy concentrates traffic on routes that can tolerate it.','w_contrast'],
 ['bs-21',['The recording preserved details','that notation alone','could not fully','represent.'],'The recording preserved details that notation alone could not fully represent.','w_relative_clause'],
 ['bs-22',['Had the student cancelled earlier,','someone on the waiting list','would have received','the available place.'],'Had the student cancelled earlier, someone on the waiting list would have received the available place.','w_conditional'],
 ['bs-23',['The results should be labeled provisional','until a more representative sample','has been collected','and analyzed.'],'The results should be labeled provisional until a more representative sample has been collected and analyzed.','w_passive'],
 ['bs-24',['Whether a crust increases infiltration','depends on','its composition,','the soil, and the rainfall.'],'Whether a crust increases infiltration depends on its composition, the soil, and the rainfall.','w_noun_clause'],
] as const;
export const buildSentences:Question[]=rows.map(([id,chunks,answer,skill],index)=>({
 id,section:'Writing',taskType:'Build a Sentence',difficulty:index%3===2?'Advanced':'Standard',topic:'academic sentence control',prompt:'Arrange the chunks to form one grammatical, logical sentence.',chunks:[...chunks],correctAnswer:answer,
 explanation:`The only ordering that preserves the required clause structure and punctuation is: “${answer}”`,skills:[skill],estimatedSeconds:55,version:1,reviewStatus:'reviewed',
}));
