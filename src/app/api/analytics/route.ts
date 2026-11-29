import { NextRequest } from 'next/server';
import { z } from 'zod';
import { adminDb } from '@/lib/db';
import { ownerOrThrow } from '@/lib/auth';
import { apiError,json,requireSameOrigin } from '@/lib/http';
export const dynamic='force-dynamic';
const Metric=z.object({post_id:z.string().uuid(),views:z.number().int().min(0).max(2_000_000_000),likes:z.number().int().min(0).max(2_000_000_000),comments:z.number().int().min(0).max(2_000_000_000),reposts:z.number().int().min(0).max(2_000_000_000)});
export async function GET(){try{const u=await ownerOrThrow();const {data,error}=await adminDb().from('post_metrics').select('post_id,views,likes,comments,reposts,origin,recorded_at').eq('user_id',u.id).limit(250);if(error)throw error;return json({metrics:data||[]});}catch(e){return apiError(e);}}
export async function POST(req:NextRequest){try{
 requireSameOrigin(req);const u=await ownerOrThrow();const raw=z.object({rows:z.array(Metric).min(1).max(250)}).parse(await req.json());
 const ids=raw.rows.map(r=>r.post_id);
 if(new Set(ids).size!==ids.length)throw new Error('ملف CSV يحتوي على معرّفات منشورات مكررة');
 const db=adminDb();const {data:owned,error:readError}=await db.from('posts').select('id').eq('user_id',u.id).eq('status','published').in('id',ids);
 if(readError)throw readError;
 if(owned?.length!==ids.length)throw new Error('استيراد الإحصاءات متاح فقط للمنشورات المنشورة المسجلة في حسابك');
 const now=new Date().toISOString();
 const {error}=await db.from('post_metrics').upsert(raw.rows.map(r=>({...r,user_id:u.id,origin:'manual_csv',recorded_at:now})),{onConflict:'user_id,post_id'});
 if(error)throw error;
 return json({imported:raw.rows.length});
}catch(e){return apiError(e);}}
