import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { currentOwner } from '@/lib/auth';
import { appUrl,requireEnv } from '@/lib/config';
export const dynamic='force-dynamic';
export async function GET(){
 const owner=await currentOwner();if(!owner)return NextResponse.redirect(`${appUrl()}/login`);
 try{
   const state=randomBytes(32).toString('hex');
   const url=new URL('https://www.linkedin.com/oauth/v2/authorization');
   url.searchParams.set('response_type','code');url.searchParams.set('client_id',requireEnv('LINKEDIN_CLIENT_ID'));
   url.searchParams.set('redirect_uri',`${appUrl()}/api/linkedin/callback`);
   url.searchParams.set('state',state);url.searchParams.set('scope','openid profile w_member_social');
   const response=NextResponse.redirect(url.toString());
   response.cookies.set('li_oauth_state',state,{httpOnly:true,secure:appUrl().startsWith('https://'),sameSite:'lax',path:'/',maxAge:600});
   return response;
 }catch{return NextResponse.redirect(`${appUrl()}/?linked=configuration`);}
}
