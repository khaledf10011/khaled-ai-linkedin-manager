import { ownerOrThrow } from '@/lib/auth';
import { adminDb } from '@/lib/db';
import { apiError } from '@/lib/http';
const headers=['title','type','status','content','scheduled_at','posted_at','linkedin_post_url','created_at'];
function csvCell(s:unknown){const text=String(s??'');return '"'+text.replace(/"/g,'""')+'"';}
export async function GET(){try{const user=await ownerOrThrow();const {data,error}=await adminDb().from('posts').select(headers.join(',')).eq('user_id',user.id).order('created_at',{ascending:false}).limit(1000);if(error)throw error;const body='\uFEFF'+headers.join(',')+'\r\n'+(data||[]).map(p=>headers.map(h=>csvCell((p as unknown as Record<string,unknown>)[h])).join(',')).join('\r\n');return new Response(body,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="khaled-linkedin-posts.csv"','Cache-Control':'no-store'}});}catch(e){return apiError(e);}}
