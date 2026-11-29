import { NextRequest } from 'next/server';
import { createHash,createHmac,timingSafeEqual } from 'node:crypto';
import { adminDb } from '@/lib/db';
import { publishLinkedIn } from '@/lib/linkedin';
import { json } from '@/lib/http';
export const dynamic='force-dynamic';
export const maxDuration=60;
function validSecret(received:string){
 const secret=process.env.CRON_SECRET;if(!secret||secret.length<24)return false;
 const a=createHash('sha256').update(received).digest();const b=createHash('sha256').update(`Bearer ${secret}`).digest();return timingSafeEqual(a,b);
}
// Supabase Cron signs a short-lived timestamp with HMAC to avoid putting the
// shared secret itself into pg_net's HTTP request queue.
function validSignedCron(req:NextRequest){
 const secret=process.env.CRON_SECRET;
 const timestamp=req.headers.get('x-cron-timestamp')||'';
 const signature=req.headers.get('x-cron-signature')||'';
 if(!secret||secret.length<24||!/^[0-9]{13}$/.test(timestamp)||!/^[a-f0-9]{64}$/i.test(signature))return false;
 if(Math.abs(Date.now()-Number(timestamp))>120000)return false;
 const expected=createHmac('sha256',secret).update(timestamp).digest('hex');
 return timingSafeEqual(Buffer.from(signature.toLowerCase(),'hex'),Buffer.from(expected,'hex'));
}
function eligible(p:Record<string,unknown>){
 const approvedAt=typeof p.approved_at==='string'?p.approved_at:null;
 const when=typeof p.scheduled_at==='string'?p.scheduled_at:null;
 return p.status==='publishing'&&!!approvedAt&&p.approved_version===p.version&&!!when&&Date.parse(when)<=Date.now()&&typeof p.content==='string'&&!!p.content.trim()&&(p.type!=='video'||(typeof p.media_urn==='string'&&/^urn:li:video:[\w-]+$/.test(p.media_urn)));
}
export async function GET(req:NextRequest){
 if(!validSecret(req.headers.get('authorization')||'')&&!validSignedCron(req))return json({error:'Unauthorized'},401);
 const db=adminDb();const {data:claimed,error}=await db.rpc('claim_due_posts',{p_limit:5});if(error)return json({error:'Unable to claim due posts'},500);
 const results:unknown[]=[];
 for(const p of claimed||[]){
  try{
   if(!eligible(p))throw new Error('Safety validation failed: content was not approved for this revision or video was not uploaded');
   const {data:account,error:accErr}=await db.from('linkedin_accounts').select('*').eq('user_id',p.user_id).maybeSingle();
   if(accErr||!account)throw new Error('LinkedIn connection missing; reconnect your account');
   const result=await publishLinkedIn(p,account);
   const {error:saveError}=await db.from('posts').update({status:'published',posted_at:new Date().toISOString(),linkedin_post_id:result.urn,linkedin_post_url:result.link,last_error:null}).eq('id',p.id).eq('status','publishing');
   if(saveError)throw new Error(`Published remotely, but could not save confirmation: ${saveError.message}`);
   results.push({id:p.id,status:'published'});
  }catch(e){
   const message=e instanceof Error?e.message:String(e);
   // Never silently retry an uncertain response: retrying can create duplicate LinkedIn posts.
   await db.from('posts').update({status:'failed',last_error:message.slice(0,900)}).eq('id',p.id).eq('status','publishing');
   results.push({id:p.id,status:'failed',reason:message.slice(0,150)});
  }
 }
 return json({processed:results.length,results});
}
