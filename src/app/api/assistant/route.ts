import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ownerOrThrow } from '@/lib/auth';
import { adminDb } from '@/lib/db';
import { apiError,json,requireSameOrigin } from '@/lib/http';
export const dynamic='force-dynamic';
const Request=z.object({instruction:z.string().trim().min(8).max(600),language:z.enum(['ar','en']).default('ar')});
const Response=z.object({explanation:z.string().max(900).default(''),items:z.array(z.object({title:z.string().trim().min(1).max(180),content:z.string().trim().min(1).max(3000),type:z.enum(['text','video'])})).min(1).max(5)});
export async function POST(req:NextRequest){try{
 requireSameOrigin(req);const owner=await ownerOrThrow();const {instruction,language}=Request.parse(await req.json());
 const secret=process.env.OPENAI_API_KEY;if(!secret)throw new Error('أضف OPENAI_API_KEY للخادم لتفعيل المساعد الذكي');
 const system=`أنت مساعد كتابة مهني لصاحب منصة LinkedIn. جهز من 1 إلى 5 مسودات فقط بناء على طلب المستخدم وباللغة ${language==='ar'?'العربية':'الإنجليزية'}. المواضيع: الإدارة المالية، السكرتارية، الإدارة الرياضية، الموارد البشرية، القيادة، Excel، الذكاء الاصطناعي. لا تكشف معلومات شخصية أو أسرار مؤسسات ولا تختلق خبرة أو أرقاماً أو أخباراً. لا تعد بالنشر. صيغة JSON بالضبط: {"explanation":"رد مختصر","items":[{"title":"عنوان","content":"نص مهني قابل للنشر + 2-4 هاشتاقات؛ أو سيناريو مفصل إذا طلب فيديو","type":"text"}]}. إذا طلب المستخدم أكثر من خمسة، أنشئ خمسة فقط. الفيديو هنا سيناريو وليس MP4.`;
 const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',messages:[{role:'system',content:system},{role:'user',content:instruction}],response_format:{type:'json_object'},temperature:0.65}),signal:AbortSignal.timeout(50000)});
 const data=await response.json();if(!response.ok)throw new Error(`تعذر إنشاء المسودات: ${data.error?.message||response.status}`);
 const result=Response.parse(JSON.parse(data.choices?.[0]?.message?.content||'{}'));
 const db=adminDb();const {data:posts,error}=await db.from('posts').insert(result.items.map(p=>({...p,user_id:owner.id,status:'draft',media_urn:null}))).select('id,title,type,status');if(error)throw error;
 return json({explanation:result.explanation,posts:posts||[],notice:'تم حفظ مسودات فقط؛ لم يُعتمد أو يُجدول أو يُنشر أي محتوى.'});
}catch(e){return apiError(e);}}
