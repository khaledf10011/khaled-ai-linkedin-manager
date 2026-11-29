import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { requireEnv } from './config';
export async function serverAuth(){
  const store=await cookies();
  return createServerClient(requireEnv('NEXT_PUBLIC_SUPABASE_URL'),requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),{
    cookies:{getAll(){return store.getAll();},setAll(items){try{items.forEach(({name,value,options})=>store.set(name,value,options));}catch{ /* Server component: refresh handled by middleware */ }}}
  });
}
export async function currentOwner(){
  const client=await serverAuth();
  const {data:{user},error}=await client.auth.getUser();
  if(error || !user || !user.email || user.email.toLowerCase()!==requireEnv('OWNER_EMAIL').trim().toLowerCase())return null;
  const {data:assurance,error:mfaError}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if(mfaError || (assurance?.nextLevel==='aal2' && assurance.currentLevel!=='aal2'))return null;
  return user;
}
export async function ownerOrThrow(){const user=await currentOwner();if(!user)throw new Error('UNAUTHORIZED');return user;}
