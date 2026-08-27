import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { testBlueprints } from '@/config/test-blueprints';
import { ensureDatabaseSchema, getPredictedScore, requestUser, upsertUser } from '@/lib/server/database';
import { isActionAllowed, recoverAutosave } from '@/lib/simulation';

const startSchema = z.object({ action:z.literal('start'), blueprintId:z.string().max(100), strict:z.boolean().default(true) }).strict();
const submitSchema = z.object({ action:z.literal('submit'), attemptId:z.string().uuid() }).strict();
const postSchema = z.discriminatedUnion('action',[startSchema,submitSchema]);
const saveSchema = z.object({ attemptId:z.string().uuid(), runtimeState:z.record(z.string(),z.unknown()) }).strict();

export async function GET(request:Request){
 await ensureDatabaseSchema();
 const user=requestUser(request); if(!user)return Response.json({error:'Sign in required.'},{status:401});
 const row=await env.DB.prepare("SELECT id, blueprint_id, mode, status, started_at, expires_at, runtime_state FROM test_attempts WHERE user_id = ? AND status = 'in-progress' ORDER BY started_at DESC LIMIT 1").bind(user.id).first<Record<string,unknown>>();
 if(!row)return Response.json({attempt:null});
 if(String(row.expires_at)<=new Date().toISOString()){
  await env.DB.prepare("UPDATE test_attempts SET status = 'expired', updated_at = ? WHERE id = ? AND user_id = ?").bind(new Date().toISOString(),row.id,user.id).run();
  return Response.json({attempt:null});
 }
 return Response.json({attempt:{...row,runtime_state:recoverAutosave(null,JSON.parse(String(row.runtime_state||'{}')))}});
}

export async function POST(request:Request){
 await ensureDatabaseSchema();
 const user=requestUser(request); if(!user)return Response.json({error:'Sign in required.'},{status:401});
 const parsed=postSchema.safeParse(await request.json()); if(!parsed.success)return Response.json({error:'Invalid test request.'},{status:400});
 await upsertUser(user); const now=new Date(); const nowIso=now.toISOString();
 if(parsed.data.action==='start'){
  const start=parsed.data;
  const blueprint=testBlueprints.find((item)=>item.id===start.blueprintId);
  if(!blueprint)return Response.json({error:'Test blueprint not found.'},{status:404});
  const settings=await env.DB.prepare("SELECT value_json FROM settings WHERE user_id = ? AND key = 'coach-state'").bind(user.id).first<{value_json:string}>();
  const preferences=settings?JSON.parse(settings.value_json) as {extendedTimer?:boolean}:{};
  const accommodation=preferences.extendedTimer?1.25:1;
  const duration=Math.round(blueprint.approximateMinutes*60*accommodation);
  const expiresAt=new Date(now.getTime()+duration*1000).toISOString(); const attemptId=crypto.randomUUID();
  await env.DB.batch([
   env.DB.prepare(`INSERT INTO test_blueprints (id, slug, name, kind, version, blueprint_json, active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, 1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET blueprint_json = excluded.blueprint_json, updated_at = excluded.updated_at`).bind(blueprint.id,blueprint.id,blueprint.name,blueprint.kind,JSON.stringify(blueprint),nowIso,nowIso),
   env.DB.prepare(`INSERT INTO test_attempts (id, user_id, blueprint_id, mode, status, started_at, expires_at, runtime_state, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'in-progress', ?, ?, ?, ?, ?)`).bind(attemptId,user.id,blueprint.id,start.strict?'strict':'practice',nowIso,expiresAt,JSON.stringify({questionIndex:0,answers:{},savedAt:nowIso}),nowIso,nowIso),
  ]);
  return Response.json({attempt:{id:attemptId,blueprintId:blueprint.id,startedAt:nowIso,expiresAt,runtimeState:{questionIndex:0,answers:{},savedAt:nowIso}}},{status:201});
 }
 const attempt=await env.DB.prepare('SELECT mode, status, expires_at FROM test_attempts WHERE id = ? AND user_id = ?').bind(parsed.data.attemptId,user.id).first<{mode:string;status:string;expires_at:string}>();
 if(!attempt)return Response.json({error:'Test attempt not found.'},{status:404});
 if(attempt.status!=='in-progress'||attempt.expires_at<=nowIso)return Response.json({error:'The server-owned test deadline has passed.'},{status:409});
 if(!isActionAllowed('submit',attempt.mode==='strict'))return Response.json({error:'Submission is not allowed.'},{status:423});
 const prediction=await getPredictedScore(user.id);
 await env.DB.prepare("UPDATE test_attempts SET status = 'submitted', submitted_at = ?, total_score = ?, confidence_min = ?, confidence_max = ?, result_json = ?, updated_at = ? WHERE id = ? AND user_id = ?")
  .bind(nowIso,prediction?.total??null,prediction?.confidence?.[0]??null,prediction?.confidence?.[1]??null,JSON.stringify(prediction),nowIso,parsed.data.attemptId,user.id).run();
 if(prediction?.total!==null&&prediction?.total!==undefined&&prediction.confidence)await env.DB.prepare('INSERT INTO score_snapshots (id,user_id,source,source_id,taken_at,reading,listening,speaking,writing,total,confidence_low,confidence_high) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
  .bind(crypto.randomUUID(),user.id,'mock',parsed.data.attemptId,nowIso,prediction.sections.reading.score,prediction.sections.listening.score,prediction.sections.speaking.score,prediction.sections.writing.score,prediction.total,prediction.confidence[0],prediction.confidence[1]).run();
 return Response.json({ok:true,prediction});
}

export async function PUT(request:Request){
 await ensureDatabaseSchema();
 const user=requestUser(request); if(!user)return Response.json({error:'Sign in required.'},{status:401});
 const parsed=saveSchema.safeParse(await request.json()); if(!parsed.success)return Response.json({error:'Invalid autosave.'},{status:400});
 const attempt=await env.DB.prepare('SELECT mode,status,expires_at FROM test_attempts WHERE id = ? AND user_id = ?').bind(parsed.data.attemptId,user.id).first<{mode:string;status:string;expires_at:string}>();
 const now=new Date().toISOString();
 if(!attempt)return Response.json({error:'Test attempt not found.'},{status:404});
 if(attempt.status!=='in-progress'||attempt.expires_at<=now)return Response.json({error:'The server-owned test deadline has passed.'},{status:409});
 if(!isActionAllowed('advance',attempt.mode==='strict'))return Response.json({error:'Autosave action not allowed.'},{status:423});
 const runtimeState={...parsed.data.runtimeState,savedAt:now};
 await env.DB.prepare('UPDATE test_attempts SET runtime_state = ?, updated_at = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(runtimeState),now,parsed.data.attemptId,user.id).run();
 return Response.json({ok:true,runtimeState,expiresAt:attempt.expires_at});
}
