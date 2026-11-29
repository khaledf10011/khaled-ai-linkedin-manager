'use client';
import { useEffect,useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { ShieldCheck,KeyRound } from 'lucide-react';
type Enrollment={id:string;qr:string;secret:string};
export default function MfaSetup({ar}:{ar:boolean}){
 const [factors,setFactors]=useState<{id:string;status:string}[]>([]);
 const [pending,setPending]=useState<Enrollment|null>(null);
 const [code,setCode]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL||'';const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'';
 const client=()=>createBrowserClient(url,key);
 async function fetchFactors(){try{const {data,error}=await client().auth.mfa.listFactors();if(error)throw error;setFactors(data.totp.map(x=>({id:x.id,status:x.status})));}catch(e){setError(e instanceof Error?e.message:'MFA error');}}
 useEffect(()=>{if(url&&key)void fetchFactors();},[]);
 async function enroll(){setBusy(true);setError('');try{const sb=client();const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Khaled AI LinkedIn Manager'});if(error)throw error;setPending({id:data.id,qr:data.totp.qr_code,secret:data.totp.secret});}catch(e){setError(e instanceof Error?e.message:'Enrolment failed');}finally{setBusy(false);}}
 async function verify(){if(!pending)return;setBusy(true);setError('');try{const sb=client();const {error}=await sb.auth.mfa.challengeAndVerify({factorId:pending.id,code});if(error)throw error;setPending(null);setCode('');await fetchFactors();}catch(e){setError(e instanceof Error?e.message:'Invalid code');}finally{setBusy(false);}}
 const active=factors.some(x=>x.status==='verified');
 return <div className="panel settings-panel"><div className="panel-heading"><h3><ShieldCheck size={18}/>{ar?'التحقق الثنائي (MFA)':'Two-factor authentication'}</h3></div><p className="muted">{active?(ar?'التحقق الثنائي مفعّل على حسابك.':'Two-factor authentication is active.'):(ar?'فعّل تطبيق Google Authenticator أو Microsoft Authenticator لحماية الدخول.':'Use an authenticator app to secure your account.')}</p>
  {!active&&!pending&&<button className="button light" onClick={enroll} disabled={busy}><KeyRound size={16}/>{ar?'تفعيل التحقق الثنائي':'Set up two-factor authentication'}</button>}
  {pending&&<div className="stack-wide"><p className="muted">{ar?'امسح الرمز بتطبيق المصادقة، ثم أدخل رمزًا من 6 أرقام:':'Scan the QR code and enter the six-digit code:'}</p><div style={{background:'white',padding:12,width:'fit-content',borderRadius:10}}><img src={pending.qr} alt="Authenticator QR code" width={180} height={180}/></div><p className="tiny muted" style={{overflowWrap:'anywhere'}}>{ar?'مفتاح الإعداد الاحتياطي (لا تشاركه):':'Manual setup secret (keep private):'} <code>{pending.secret}</code></p><input aria-label="TOTP code" value={code} onChange={e=>setCode(e.target.value)} maxLength={6} inputMode="numeric" placeholder="000000"/><button className="button primary" disabled={busy||code.length!==6} onClick={verify}>{ar?'تأكيد التفعيل':'Verify and activate'}</button></div>}
  {error&&<p className="error-line">{error}</p>}
 </div>;
}
