import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/db';
import { ownerOrThrow } from '@/lib/auth';
import { apiError,json,requireSameOrigin } from '@/lib/http';
import { z } from 'zod';
export const dynamic='force-dynamic';
const Settings=z.object({posts_per_day:z.number().int().min(0).max(10),videos_per_day:z.number().int().min(0).max(10),active_days:z.array(z.number().int().min(0).max(6)).min(1).max(7),publishing_paused:z.boolean(),language:z.enum(['ar','en'])});
export async function GET(){try{const u=await ownerOrThrow();const db=adminDb();let {data:s,error}=await db.from('owner_settings').select('*').eq('user_id',u.id).maybeSingle();if(error)throw error;if(!s){const result=await db.from('owner_settings').upsert({user_id:u.id}).select().single();if(result.error)throw result.error;s=result.data;}const {data:a,error:linkedError}=await db.from('linkedin_accounts').select('person_id,display_name,expires_at,scopes,updated_at').eq('user_id',u.id).maybeSingle();if(linkedError)throw linkedError;return json({settings:s,linkedin:a,aiEnabled:Boolean(process.env.OPENAI_API_KEY),videoEnabled:Boolean(process.env.SHOTSTACK_API_KEY)});}catch(e){return apiError(e);}}
export async function PATCH(req:NextRequest){try{requireSameOrigin(req);const u=await ownerOrThrow();const body=Settings.parse(await req.json());const db=adminDb();const {data,error}=await db.from('owner_settings').upsert({user_id:u.id,...body,updated_at:new Date().toISOString()}).select('*').single();if(error)throw error;return json({settings:data});}catch(e){return apiError(e);}}
