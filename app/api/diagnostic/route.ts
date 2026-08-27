import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getPredictedScore, requestUser } from '@/lib/server/database';
import { generateStudyPlan } from '@/lib/study-plan';

const schema=z.object({attemptId:z.string().uuid()}).strict();
export async function POST(request:Request){
 const user=requestUser(request); if(!user)return Response.json({error:'Sign in required.'},{status:401});
 const parsed=schema.safeParse(await request.json()); if(!parsed.success)return Response.json({error:'Invalid diagnostic completion.'},{status:400});
 const attempt=await env.DB.prepare('SELECT status,expires_at FROM test_attempts WHERE id = ? AND user_id = ?').bind(parsed.data.attemptId,user.id).first<{status:string;expires_at:string}>();
 if(!attempt)return Response.json({error:'Diagnostic attempt not found.'},{status:404});
 if(attempt.status!=='in-progress'||attempt.expires_at<=new Date().toISOString())return Response.json({error:'The diagnostic has expired.'},{status:409});
 const sections=await env.DB.prepare('SELECT lower(section) AS section, COUNT(*) AS count FROM responses WHERE user_id = ? AND attempt_id = ? GROUP BY lower(section)').bind(user.id,parsed.data.attemptId).all<{section:string;count:number}>();
 if(new Set(sections.results.map((row)=>row.section)).size<4)return Response.json({error:'Complete at least one task in each section before finishing.'},{status:400});
 const prediction=await getPredictedScore(user.id); if(!prediction)return Response.json({error:'No score evidence is available.'},{status:409});
 const now=new Date().toISOString();
 const [lowest,highest]=await env.DB.batch([
  env.DB.prepare('SELECT section,skill,mastery,attempts FROM skill_mastery WHERE user_id = ? AND attempts >= 2 ORDER BY mastery ASC,attempts DESC LIMIT 3').bind(user.id),
  env.DB.prepare('SELECT section,skill,mastery,attempts FROM skill_mastery WHERE user_id = ? AND attempts >= 2 ORDER BY mastery DESC,attempts DESC LIMIT 3').bind(user.id),
 ]);
 const settings=await env.DB.prepare("SELECT value_json FROM settings WHERE user_id = ? AND key = 'coach-state'").bind(user.id).first<{value_json:string}>();
 const saved=settings?JSON.parse(settings.value_json) as {weeklyHours?:number;preferredDays?:string[]}:{};
 const weaknesses=(lowest.results as Array<{section:string;skill:string;mastery:number}>);
 const plan=generateStudyPlan((saved.weeklyHours??6)*60,saved.preferredDays??[],weaknesses);
 const writes = [
  env.DB.prepare("UPDATE test_attempts SET status='submitted',submitted_at=?,total_score=?,confidence_min=?,confidence_max=?,result_json=?,updated_at=? WHERE id=? AND user_id=?").bind(now,prediction.total,prediction.confidence?.[0]??null,prediction.confidence?.[1]??null,JSON.stringify(prediction),now,parsed.data.attemptId,user.id),
  env.DB.prepare('INSERT INTO study_plans (id,user_id,start_date,end_date,plan_json,source,version,created_at,updated_at) VALUES (?,?,?,?,? ,?,1,?,?)').bind(crypto.randomUUID(),user.id,now.slice(0,10),null,JSON.stringify(plan),'diagnostic',now,now),
 ];
 if(prediction.total!==null&&prediction.confidence){
  writes.push(env.DB.prepare('INSERT INTO score_snapshots (id,user_id,source,source_id,taken_at,reading,listening,speaking,writing,total,confidence_low,confidence_high) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),user.id,'diagnostic',parsed.data.attemptId,now,prediction.sections.reading.score,prediction.sections.listening.score,prediction.sections.speaking.score,prediction.sections.writing.score,prediction.total,prediction.confidence[0],prediction.confidence[1]));
 }
 await env.DB.batch(writes);
 return Response.json({prediction,priorities:lowest.results,strengths:highest.results});
}
