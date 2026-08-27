import type { Question } from './types';

const rows = [
 ['lcr-01','Could you send me the revised schedule before lunch?',['Sure, I’ll attach the latest version.','Lunch was served in the courtyard.','The schedule revises the committee.','I sent before the printer.'],'a'],
 ['lcr-02','I’m afraid the study room is already reserved.',['The room studies every evening.','Then let’s check whether the library has one free.','I reserved the book yesterday afraid.','Already is a useful signal.'],'b'],
 ['lcr-03','Why don’t we ask Professor Lee for an extension?',['She teaches environmental chemistry.','The assignment is on the portal.','That might help, especially if we explain the delay.','I extended the cable across the room.'],'c'],
 ['lcr-04','Did you manage to register for the workshop?',['It manages several workshops.','The register is beside the door.','Workshops usually finish by six.','Yes, I got the confirmation this morning.'],'d'],
 ['lcr-05','The printer keeps stopping halfway through the job.',['Let’s check whether the paper tray is jammed.','Halfway is near the elevator.','The job keeps the printer.','I printed my résumé last month.'],'a'],
 ['lcr-06','Would you mind lowering the music a little?',['The music department is downstairs.','Not at all—I’ll turn it down.','A little music can improve memory.','I lowered the shelf yesterday.'],'b'],
 ['lcr-07','I thought the lecture started at three.',['The lecture covered coastal erosion.','Three students started the discussion.','It did, but the room changed at the last minute.','I thought carefully about the answer.'],'c'],
 ['lcr-08','How long will the equipment inspection take?',['The equipment belongs to the engineering lab.','Inspection is required every semester.','It took the north entrance.','About twenty minutes, unless we find a problem.'],'d'],
 ['lcr-09','I can’t find the article you mentioned.',['Try searching by the author’s last name.','The article mentioned a river delta.','I can find the mention interesting.','It was longer than the textbook.'],'a'],
 ['lcr-10','Do we need to bring anything to the field trip?',['The field is behind the science building.','Just water and a notebook; the guide provides the rest.','Anything can be difficult to bring.','We need the trip because it is a field.'],'b'],
 ['lcr-11','The cafeteria line is moving unusually slowly today.',['Today’s menu includes vegetable soup.','The line is painted near the entrance.','One register is closed, so that may be the reason.','I moved the table slowly.'],'c'],
 ['lcr-12','Can I submit the form electronically?',['The electronics lab has a new form.','I submitted to the lecture.','Forms are usually one page.','Yes, upload the signed copy to your account.'],'d'],
 ['lcr-13','I’m not sure this source is reliable enough to cite.',['Check who published it and whether the evidence is documented.','Citations appear at the end of the paper.','The source is near the fountain.','I am reliable on Tuesdays.'],'a'],
 ['lcr-14','The bus arrived before I reached the stop.',['The stop is across from the bookstore.','That’s frustrating. When is the next one?','I reached the article’s conclusion.','The bus arrived in a blue color.'],'b'],
 ['lcr-15','Would Thursday work better for our group meeting?',['Groups work better with clear roles.','Thursday is named after an old god.','Yes, everyone seems to be free after four.','I worked on the report yesterday.'],'c'],
 ['lcr-16','I forgot to save the spreadsheet before closing it.',['The spreadsheet compares monthly costs.','Closing the window reduces noise.','I saved a seat for you.','Maybe the program created an automatic recovery copy.'],'d'],
 ['lcr-17','Why was the outdoor concert moved inside?',['The forecast called for heavy rain.','Inside tickets cost the same amount.','The concert featured student musicians.','Outdoor spaces can hold many people.'],'a'],
 ['lcr-18','This paragraph doesn’t seem connected to my main claim.',['The claim is on the insurance form.','You could add a link or remove the paragraph.','Paragraphs usually contain sentences.','I connected the laptop to the screen.'],'b'],
 ['lcr-19','Could I borrow your charger for a few minutes?',['The charger was expensive.','A few minutes passed quickly.','Of course; I won’t need it until class ends.','I borrowed a novel from the library.'],'c'],
 ['lcr-20','The museum tour is full, but I put my name on the waiting list.',['The museum displays regional pottery.','A tour can take more than an hour.','Your name is easy to spell.','Good—someone may cancel before Friday.'],'d'],
 ['lcr-21','I’m having trouble hearing the recording clearly.',['Try using headphones and reducing the playback speed.','The recording discusses hearing research.','Trouble can clarify the answer.','I recorded the lecture last year.'],'a'],
 ['lcr-22','Do you know when the scholarship decisions are announced?',['The scholarship supports first-year students.','The website says applicants will hear by May tenth.','The decision was carefully announced.','I know several applicants.'],'b'],
] as const;

export const listenChooseResponse: Question[] = rows.map(([id,audioScript,answers,correctAnswer],index)=>({
 id,section:'Listening',taskType:'Listen and Choose a Response',difficulty:index%3===2?'Advanced':index%3===1?'Standard':'Foundation',topic:'campus interaction',
 prompt:'Which response is most appropriate?',audioScript,options:answers.map((text,i)=>({id:String.fromCharCode(97+i),text})),correctAnswer,
 explanation:'The correct response directly addresses the speaker’s request, problem, or question in a natural exchange.',
 distractorExplanations:Object.fromEntries(answers.map((text,i)=>[String.fromCharCode(97+i),String.fromCharCode(97+i)===correctAnswer?'This response directly continues the exchange.':`“${text}” overlaps in vocabulary but does not answer the speaker’s communicative purpose.`])),
 skills:['l_response_intent'],estimatedSeconds:35,version:1,reviewStatus:'reviewed',
}));
