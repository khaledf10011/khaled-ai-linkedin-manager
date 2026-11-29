import { NextRequest } from 'next/server';
import { ownerOrThrow,serverAuth } from '@/lib/auth';
import { apiError,json,requireSameOrigin } from '@/lib/http';
import { z } from 'zod';
import { riyadhDate } from '@/lib/daily';
export const dynamic='force-dynamic';
const PostInput=z.object({title:z.string().trim().min(1).max(180),content:z.string().trim().min(1).max(3000),type:z.enum(['text','video']).default('text'),media_urn:z.string().max(200).nullable().optional()});
export async function GET(){try{const user=await ownerOrThrow();const db=await serverAuth();const {data,error}=await db.from('posts').select('*').eq('user_id',user.id).or(`daily_for.is.null,daily_for.lte.${riyadhDate()}`).order('created_at',{ascending:false}).limit(250);if(error)throw error;return json({posts:data||[]});}catch(e){return apiError(e);}}
export async function POST(req:NextRequest){try{requireSameOrigin(req);const user=await ownerOrThrow();const input=PostInput.parse(await req.json());const db=await serverAuth();const {data,error}=await db.from('posts').insert({user_id:user.id,...input,media_urn:input.media_urn||null,status:'draft'}).select('*').single();if(error)throw error;return json({post:data},201);}catch(e){return apiError(e);}}
export async function PATCH(req:NextRequest){try{
 requireSameOrigin(req);const user=await ownerOrThrow();const body=await req.json();const id=z.string().uuid().parse(body.id);const action=z.enum(['edit','review','approve','reject','schedule','reschedule','unschedule']).parse(body.action);
 const db=await serverAuth();const {data:old,error:readError}=await db.from('posts').select('*').eq('id',id).eq('user_id',user.id).single();if(readError||!old)throw new Error('المحتوى غير موجود');
 if(action==='approve'){
   const {data,error}=await db.rpc('approve_post',{p_id:id,p_user:user.id,p_version:old.version});if(error)throw error;return json({post:data});
 }
 if(action==='reschedule'){
   const when=z.string().datetime({offset:true}).parse(body.when);
   const {data,error}=await db.rpc('reschedule_post',{p_id:id,p_user:user.id,p_when:when});if(error)throw error;
   return json({post:data});
 }
 if(action==='schedule'){
   const {data:linked}=await db.from('linkedin_accounts').select('user_id').eq('user_id',user.id).maybeSingle();
   if(!linked)throw new Error('اربط حساب LinkedIn أولاً قبل الجدولة التلقائية');
   const when=z.string().datetime({offset:true}).parse(body.when);
   const {data,error}=await db.rpc('schedule_post',{p_id:id,p_user:user.id,p_when:when});if(error)throw error;return json({post:data});
 }
 let updates:Record<string,unknown>={};
 if(action==='edit'){
   if(['publishing','published'].includes(old.status))throw new Error('لا يمكن تعديل منشور بدأ نشره أو نُشر بالفعل');
   const data=PostInput.parse(body.data);
   updates={title:data.title,content:data.content,type:data.type,media_urn:data.media_urn||null};
 }else if(action==='review'){
   if(!['draft','rejected','failed'].includes(old.status))throw new Error('لا يمكن إرسال هذا المحتوى للمراجعة الآن');
   updates={status:'review'};
 }else if(action==='reject'){
   if(['publishing','published'].includes(old.status))throw new Error('تعذر رفض محتوى بدأ نشره');
   updates={status:'rejected',approved_at:null,approved_version:null,scheduled_at:null};
 }else if(action==='unschedule'){
   if(old.status!=='scheduled')throw new Error('المحتوى ليس مجدولًا');
   updates={status:'approved',scheduled_at:null};
 }
 const {data,error}=await db.from('posts').update(updates).eq('id',id).eq('user_id',user.id).eq('version',old.version).select('*').single();if(error||!data)throw new Error(error?.message||'حدث تعديل متزامن، أعد تحميل الصفحة');return json({post:data});
}catch(e){return apiError(e);}}
export async function DELETE(req:NextRequest){try{requireSameOrigin(req);const user=await ownerOrThrow();const id=z.string().uuid().parse(new URL(req.url).searchParams.get('id'));const db=await serverAuth();const {data:post}=await db.from('posts').select('status').eq('id',id).eq('user_id',user.id).single();if(!post||['publishing','published'].includes(post.status))throw new Error('لا يمكن حذف المنشور بعد بدء نشره');const {error}=await db.from('posts').delete().eq('id',id).eq('user_id',user.id);if(error)throw error;return json({ok:true});}catch(e){return apiError(e);}}
