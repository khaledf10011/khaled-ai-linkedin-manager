import { NextRequest } from 'next/server';
import { ownerOrThrow } from '@/lib/auth';
import { apiError,json,requireSameOrigin } from '@/lib/http';
import { z } from 'zod';
export const dynamic='force-dynamic';
const Input=z.object({topic:z.string().trim().min(3).max(300),language:z.enum(['ar','en']).default('ar'),type:z.enum(['text','video']).default('text'),length:z.enum(['short','medium','long']).default('medium')});
export async function POST(req:NextRequest){try{requireSameOrigin(req);await ownerOrThrow();const {topic,language,type,length}=Input.parse(await req.json());const token=process.env.OPENAI_API_KEY;if(!token)throw new Error('توليد المحتوى بالذكاء الاصطناعي غير مفعّل. أضف OPENAI_API_KEY إلى الخادم.');
 const system=`أنت محرر محتوى LinkedIn احترافي لمنصة شخصية باسم خالد البدراني. لا تدّعي وجود خبرات أو نتائج أو أحداث غير موثقة. لا تكتب بيانات سرية، ولا توحي أنك تحققت من بيانات خارجية. أعطِ محتوى مفيدًا وليس سبام. اكتب ${language==='ar'?'بالعربية السعودية المهنية':'بالإنجليزية المهنية'}. ${type==='video'?'أنشئ سيناريو فيديو قابلًا للتحويل إلى مشاهد ويشمل: الخطاف، 4-6 مشاهد مع النص على الشاشة والنص الصوتي والخاتمة. لا تدّع أن فيديو MP4 تم توليده.':'اكتب منشورًا احترافيًا يتضمن افتتاحية جذابة وفائدة عملية وخاتمة مع 2-4 هاشتاقات.'} الطول ${length}. أجب بصيغة JSON فقط: {"title":"عنوان قصير","content":"نص المنشور أو السيناريو"}`;
 const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',messages:[{role:'system',content:system},{role:'user',content:topic}],response_format:{type:'json_object'},temperature:0.6}),signal:AbortSignal.timeout(40000)});
 const raw=await response.json();if(!response.ok)throw new Error(`مزود الذكاء الاصطناعي: ${raw.error?.message||response.status}`);
 const output=JSON.parse(raw.choices?.[0]?.message?.content||'{}');
 if(typeof output.title!=='string'||typeof output.content!=='string')throw new Error('استجابة الذكاء الاصطناعي غير مكتملة');
 return json({title:output.title.slice(0,180),content:output.content.slice(0,3000),note:type==='video'?'هذا سيناريو فيديو، وليس ملف MP4. يلزم إنتاج الفيديو ورفعه عبر LinkedIn لإتمام النشر.':null});
}catch(e){return apiError(e);}}
