import type { Question } from './types';
const rows=[
 ['email-01','Your laboratory section conflicts with a required seminar next week. Write to the laboratory coordinator.',['Explain the scheduling conflict.','Ask whether another section has space.','State two times you could attend.']],
 ['email-02','A book you returned is still listed as overdue. Write to the library circulation desk.',['Identify the book and return date.','Explain how it was returned.','Ask what evidence or action is needed.']],
 ['email-03','You cannot attend a volunteer orientation because of illness. Write to the organizer.',['Explain that you are unable to attend.','Ask about a make-up option.','Confirm that you still want to volunteer.']],
 ['email-04','Your residence heater has stopped working during cold weather. Write to housing maintenance.',['Describe the problem and when it began.','Mention any troubleshooting already attempted.','Request a repair timeframe.']],
 ['email-05','A group member has not received access to a shared research folder. Write to the course assistant.',['Identify the group and student.','Explain how the missing access affects the work.','Ask for access before a specific deadline.']],
 ['email-06','You were charged twice for one campus bus pass. Write to transportation services.',['Provide the purchase date.','Describe both charges.','Request a refund or instructions.']],
 ['email-07','A professor’s posted office hours overlap with your required class. Write to the professor.',['Explain the overlap.','Briefly state what you need to discuss.','Propose two alternative times.']],
 ['email-08','You registered for a workshop but no longer can attend. Write to the organizer.',['State which workshop you registered for.','Cancel your place promptly.','Ask whether any further action is required.']],
 ['email-09','The title of your presentation is incorrect in the conference program. Write to the program editor.',['Give the incorrect title.','Provide the exact corrected title.','Ask whether the online version can be updated.']],
 ['email-10','You need permission to photograph an object in a local museum for a class project. Write to the collections manager.',['Describe the project and object.','Explain how the image will be used.','Ask about rules and available times.']],
 ['email-11','A package notification lists the wrong residence pickup desk. Write to campus mail services.',['Provide the tracking or notification number.','Explain the location mismatch.','Ask where and when to collect it.']],
 ['email-12','You received helpful feedback from a career adviser. Write a follow-up email.',['Thank the adviser specifically.','Describe one revision you made.','Ask one focused follow-up question.']],
] as const;
export const emailQuestions:Question[]=rows.map(([id,prompt,requiredPoints],index)=>({
 id,section:'Writing',taskType:'Write an Email',difficulty:index%4===3?'Advanced':'Standard',topic:'campus communication',prompt,requiredPoints:[...requiredPoints],
 explanation:'A complete response addresses all three points with a clear request and appropriate professional tone.',rubric:['Task completion','Organization','Clarity','Grammar and vocabulary','Appropriate register'],skills:['w_email_task','w_register','w_development'],estimatedSeconds:420,version:1,reviewStatus:'reviewed',
}));
