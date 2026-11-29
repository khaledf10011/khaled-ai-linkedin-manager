import { NextRequest } from 'next/server';
import { ownerOrThrow,serverAuth } from '@/lib/auth';
import { apiError,json,requireSameOrigin } from '@/lib/http';
export async function POST(req:NextRequest){try{requireSameOrigin(req);const user=await ownerOrThrow();const db=await serverAuth();const {error}=await db.from('linkedin_accounts').delete().eq('user_id',user.id);if(error)throw error;return json({ok:true,message:'تم فصل الربط المحلي. لإلغاء التفويض نهائيًا، راجع LinkedIn Settings > Permitted services.'});}catch(e){return apiError(e);}}
