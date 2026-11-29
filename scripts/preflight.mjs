// Run: node --env-file=.env.local scripts/preflight.mjs (Node.js 20+)
// Never print credentials or tokens to the terminal.
const required=['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_ANON_KEY','OWNER_EMAIL','APP_URL','LINKEDIN_CLIENT_ID','LINKEDIN_CLIENT_SECRET','TOKEN_ENCRYPTION_KEY','CRON_SECRET'];
let errors=0;
const serverKey=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
if (!serverKey.trim() || /^(YOUR_|ANOTHER_RANDOM|64_CHARACTER)/.test(serverKey)) {
 console.log('✗ SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY): مفقود/تجريبي');
 errors++;
} else console.log('✓ Supabase server key: محدد');

for (const key of required){
 const value=(process.env[key]||'').trim();const valid=value && !/^(YOUR_|ANOTHER_RANDOM|64_CHARACTER)/.test(value) && !value.includes('YOUR-PROJECT');
 console.log(`${valid?'✓':'✗'} ${key}: ${valid?'محدد':'مفقود/تجريبي'}`);if(!valid)errors++;
}
if(process.env.TOKEN_ENCRYPTION_KEY && !/^[a-f\d]{64}$/i.test(process.env.TOKEN_ENCRYPTION_KEY)){
 console.log('✗ TOKEN_ENCRYPTION_KEY يجب أن يتكون من 64 رمز hex');errors++;
}
if(process.env.CRON_SECRET && process.env.CRON_SECRET.length<24){console.log('✗ CRON_SECRET قصير جدًا');errors++;}
for(const k of ['APP_URL','NEXT_PUBLIC_SUPABASE_URL']){try{const u=new URL(process.env[k]||'');if(u.protocol!=='https:'&&!(k==='APP_URL'&&u.hostname==='localhost'))throw new Error('HTTPS required');}catch{console.log(`✗ ${k}: رابط HTTPS صحيح مطلوب (أو localhost للتجربة)`);errors++;}}
console.log(`\n${errors===0?'جاهز للتهيئة التالية — الاتصال الفعلي يحتاج فحصًا بعد النشر':`${errors} مشكلة في إعدادات البيئة. عدلها قبل رفع الموقع.`}`);
if(errors)process.exitCode=1;
