import { NextRequest,NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { timingSafeEqual } from 'node:crypto';
import { currentOwner } from '@/lib/auth';
import { appUrl,requireEnv } from '@/lib/config';
import { adminDb } from '@/lib/db';
import { encryptToken } from '@/lib/crypt';
export const dynamic='force-dynamic';
const redirect=(status:string)=>{const response=NextResponse.redirect(`${appUrl()}/?linked=${encodeURIComponent(status)}`);response.cookies.delete('li_oauth_state');return response;};
export async function GET(req:NextRequest){
 const user=await currentOwner();if(!user)return NextResponse.redirect(`${appUrl()}/login`);
 const store=await cookies();const expected=store.get('li_oauth_state')?.value;store.delete('li_oauth_state');
 const state=req.nextUrl.searchParams.get('state')||'';const code=req.nextUrl.searchParams.get('code');
 if(req.nextUrl.searchParams.get('error'))return redirect('rejected');
 if(!code||!expected||state.length!==expected.length||!timingSafeEqual(Buffer.from(state),Buffer.from(expected)))return redirect('state_error');
 try{
  const params=new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:`${appUrl()}/api/linkedin/callback`,client_id:requireEnv('LINKEDIN_CLIENT_ID'),client_secret:requireEnv('LINKEDIN_CLIENT_SECRET')});
  const response=await fetch('https://www.linkedin.com/oauth/v2/accessToken',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:params.toString(),signal:AbortSignal.timeout(15000)});
  const token=await response.json();if(!response.ok||!token.access_token)throw new Error('LinkedIn OAuth token exchange failed');
  const profileRes=await fetch('https://api.linkedin.com/v2/userinfo',{headers:{Authorization:`Bearer ${token.access_token}`},signal:AbortSignal.timeout(15000)});
  const profile=await profileRes.json();if(!profileRes.ok||!profile.sub)throw new Error('LinkedIn did not provide a member identifier');
  const {error}=await adminDb().from('linkedin_accounts').upsert({user_id:user.id,person_id:String(profile.sub),display_name:profile.name||profile.given_name||null,access_token_enc:encryptToken(token.access_token),expires_at:Number(token.expires_in)>0?new Date(Date.now()+Number(token.expires_in)*1000).toISOString():null,scopes:token.scope||'openid profile w_member_social',updated_at:new Date().toISOString()});
  if(error)throw error;
  return redirect('success');
 }catch{return redirect('error');}
}
