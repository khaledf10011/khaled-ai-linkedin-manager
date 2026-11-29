'use client';
import { useEffect,useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { LockKeyhole,ArrowLeft,ShieldCheck,Mail } from 'lucide-react';
export default function Login(){
  const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [otp,setOtp]=useState('');const [factor,setFactor]=useState<string|null>(null);const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  const [showPassword,setShowPassword]=useState(false);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL||'';const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'';
  useEffect(()=>{
    async function loadChallenge(){
      if(window.location.search.includes('link=expired')){
        setMessage('انتهت صلاحية الرابط أو فُتح في متصفح مختلف. اطلب رابطًا جديدًا.');
      }
      if(!url||!key)return;
      const sb=createBrowserClient(url,key);
      const {data:level}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if(level?.nextLevel!=='aal2'||level.currentLevel==='aal2')return;
      const {data}=await sb.auth.mfa.listFactors();
      const totp=data?.totp.find(item=>item.status==='verified');
      if(totp){setFactor(totp.id);setMessage('أدخل رمز التحقق الثنائي');}
    }
    void loadChallenge();
  },[url,key]);
  async function sendLink(e:React.FormEvent){
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try{
      const response=await fetch('/api/auth/link',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:email.trim()}),
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error);
      setMessage('إذا كان هذا بريد حسابك، بيصلك رابط الدخول. افتحه في نفس المتصفح.');
    }catch(error){
      setMessage(error instanceof Error?error.message:'تعذر إرسال رابط الدخول.');
    }finally{
      setBusy(false);
    }
  }
  async function login(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage('');try{
    if(!url||!key)throw new Error('لم تُضبط مفاتيح Supabase بعد');
    const sb=createBrowserClient(url,key);const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;
    const {data:level}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if(level?.nextLevel==='aal2'&&level.currentLevel!=='aal2'){
      const {data:factors,error:err}=await sb.auth.mfa.listFactors();if(err)throw err;
      const totp=factors.totp.find(f=>f.status==='verified');
      if(totp){setFactor(totp.id);setMessage('أدخل رمز التحقق الثنائي');return;}
    }
    window.location.assign('/');
  }catch(err){setMessage(err instanceof Error?err.message:'تعذر تسجيل الدخول');}finally{setBusy(false);}}
  async function verify(e:React.FormEvent){e.preventDefault();setBusy(true);try{const sb=createBrowserClient(url,key);const {error}=await sb.auth.mfa.challengeAndVerify({factorId:factor!,code:otp});if(error)throw error;window.location.assign('/');}catch(err){setMessage(err instanceof Error?err.message:'رمز غير صحيح');}finally{setBusy(false);}}
  return <main className="login-wrap"><div className="login-card"><div className="brandmark big">K<span>✦</span></div><div className="eyebrow">YOUR PRIVATE WORKSPACE</div><h1>Khaled AI <span className="gold">LinkedIn Manager</span></h1><p className="muted">منصة شخصية لإدارة المحتوى بذكاء وأمان</p><div className="rule"/>
    <form onSubmit={factor?verify:showPassword?login:sendLink} className="stack">{!factor?<><label>البريد الإلكتروني<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="email@example.com" dir="ltr"/></label>{showPassword&&<label>كلمة المرور<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" dir="ltr"/></label>}</>:<label>رمز تطبيق التحقق<input required inputMode="numeric" pattern="[0-9]{6}" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="000000" dir="ltr"/></label>}
    {message&&<p className="notice">{message}</p>}<button className="button primary" type="submit" disabled={busy}>{factor||showPassword?<LockKeyhole size={17}/>:<Mail size={17}/>} {busy?'جارٍ التحقق...':factor?'تأكيد الرمز':showPassword?'تسجيل الدخول':'أرسل رابط الدخول'}<ArrowLeft size={16}/></button></form>{!factor&&<button className="text-link" type="button" disabled={busy} onClick={()=>{setShowPassword(value=>!value);setMessage('');}}>{showPassword?'الدخول برابط البريد':'طريقة دخول احتياطية'}</button>}<p className="security"><ShieldCheck size={17}/> حساب المالك فقط · لا يوجد تسجيل عام</p></div></main>;
}
