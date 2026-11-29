import { NextRequest } from 'next/server';
import { z } from 'zod';
import { adminDb } from '@/lib/db';
import { ownerOrThrow } from '@/lib/auth';
import { apiError,json,requireSameOrigin } from '@/lib/http';
import { videoEdit,shotstack,shotstackEnvironment } from '@/lib/shotstack';
export const dynamic='force-dynamic';
const Settings=z.object({post_id:z.string().uuid(),duration:z.union([z.literal(15),z.literal(30),z.literal(60),z.literal(90)]),aspect:z.enum(['9:16','16:9','1:1']),voice:z.boolean(),music:z.boolean(),visuals:z.boolean()});
export async function POST(req:NextRequest){try{
 requireSameOrigin(req);const owner=await ownerOrThrow();const settings=Settings.parse(await req.json());
 const db=adminDb();const {data:post,error:readError}=await db.from('posts').select('id,title,content,type,status').eq('user_id',owner.id).eq('id',settings.post_id).single();
 if(readError||!post||post.type!=='video'||['publishing','published'].includes(post.status))throw new Error('احفظ سيناريو فيديو قابل للتعديل قبل إنشاء الفيديو');
 const {data:latest}=await db.from('video_renders').select('status').eq('user_id',owner.id).eq('post_id',post.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
 if(latest&&!['failed','done'].includes(latest.status))throw new Error('يوجد فيديو قيد المعالجة، راجع حالته قبل طلب جديد');
 const env=shotstackEnvironment();const response=await shotstack('/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(videoEdit(post,settings))},env);
 const providerId=response.response?.id;if(typeof providerId!=='string')throw new Error('مزود الفيديو لم يُرجع معرّف العملية');
 const {data,error}=await db.from('video_renders').insert({user_id:owner.id,post_id:post.id,provider_id:providerId,provider_env:env,duration:settings.duration,aspect_ratio:settings.aspect,status:'queued'}).select('id,status').single();
 if(error)throw new Error('تم إرسال طلب إنتاج الفيديو ولكن حفظه في قاعدة البيانات تعذر؛ افحص لوحة Shotstack قبل إعادة المحاولة');
 return json({render:data});
}catch(e){return apiError(e);}}
export async function GET(req:NextRequest){try{
 const owner=await ownerOrThrow();const postId=z.string().uuid().parse(req.nextUrl.searchParams.get('post_id'));
 const db=adminDb();const {data:job,error}=await db.from('video_renders').select('*').eq('user_id',owner.id).eq('post_id',postId).order('created_at',{ascending:false}).limit(1).maybeSingle();if(error)throw error;if(!job)return json({render:null});
 if(!['failed','done'].includes(job.status)){
  const remote=await shotstack(`/render/${encodeURIComponent(job.provider_id)}`,{},job.provider_env);
  const status=remote.response?.status||'queued';const url=typeof remote.response?.url==='string' && /^https:\/\//.test(remote.response.url)?remote.response.url:null;
  const {data:updated,error:updateErr}=await db.from('video_renders').update({status,error:status==='failed'?String(remote.response?.error||'Render failed').slice(0,500):null,output_url:status==='done'?url:null,updated_at:new Date().toISOString()}).eq('id',job.id).eq('user_id',owner.id).select('*').single();if(updateErr)throw updateErr;return json({render:updated});
 }
 return json({render:job});
}catch(e){return apiError(e);}}
