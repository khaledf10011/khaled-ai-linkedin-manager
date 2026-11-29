import { adminDb } from '@/lib/db';
import { ownerOrThrow } from '@/lib/auth';
import { apiError,json } from '@/lib/http';
export const dynamic='force-dynamic';
export async function GET(){try{const user=await ownerOrThrow();const {data,error}=await adminDb().from('post_events').select('post_id,previous_status,status,version,happened_at').eq('user_id',user.id).order('happened_at',{ascending:false}).limit(40);if(error)throw error;return json({events:data||[]});}catch(e){return apiError(e);}}
