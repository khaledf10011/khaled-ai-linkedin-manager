import { decryptToken } from './crypt';
export type LinkedinAccount={access_token_enc:string;person_id:string;expires_at:string|null;display_name:string|null};
function headers(accessToken:string){return {'Authorization':`Bearer ${accessToken}`,'Content-Type':'application/json','LinkedIn-Version':process.env.LINKEDIN_VERSION||'202611','X-Restli-Protocol-Version':'2.0.0'};}
export async function publishLinkedIn(post:{content:string;type:string;title:string;media_urn:string|null},account:LinkedinAccount){
  if(account.expires_at && new Date(account.expires_at).getTime() <= Date.now()+1000)throw new Error('انتهى تفويض LinkedIn. أعد ربط الحساب من الإعدادات.');
  const body:Record<string,unknown>={author:`urn:li:person:${account.person_id}`,commentary:post.content,visibility:'PUBLIC',distribution:{feedDistribution:'MAIN_FEED',targetEntities:[],thirdPartyDistributionChannels:[]},lifecycleState:'PUBLISHED',isReshareDisabledByAuthor:false};
  if(post.type==='video'){
    if(!post.media_urn || !/^urn:li:video:[\w-]+$/.test(post.media_urn))throw new Error('يجب رفع الفيديو إلى LinkedIn وإدخال URN صالح قبل جدولته.');
    body.content={media:{id:post.media_urn,title:post.title}};
  }
  const res=await fetch('https://api.linkedin.com/rest/posts',{method:'POST',headers:headers(decryptToken(account.access_token_enc)),body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  const raw=await res.text();
  if(!res.ok)throw new Error(`LinkedIn HTTP ${res.status}: ${raw.slice(0,350)}`);
  const urn=res.headers.get('x-restli-id')||res.headers.get('X-RestLi-Id');
  return {urn,link:urn && /^urn:li:(share|ugcPost):/.test(urn)?`https://www.linkedin.com/feed/update/${urn}/`:null};
}
