# ابدأ من هنا — منصة Khaled AI LinkedIn Manager

**هذه ملفات برنامج جاهزة للتهيئة والنشر، وليست رابط موقع يعمل حاليًا.** نشرها يتطلب حسابات تملكها، ومفاتيح خدمة لا تُرسل لأحد.

## تشغيلها سحابيًا على الكمبيوتر والجوال

1. أنشئ مشروع Supabase مجانيًا من https://supabase.com. في SQL Editor شغّل `supabase/schema.sql` كاملًا. أنشئ مستخدم Auth ببريدك، ثم عطّل التسجيل العام، واضبط `OWNER_EMAIL` مطابقًا له.
2. أنشئ مستودع GitHub خاصًا **Private** وضع ملفات المشروع داخله. لا ترفع `.env.local` أو مفاتيح API.
3. من https://vercel.com ارفع المستودع بوصفه Next.js، وضع المتغيرات المذكورة في `.env.example` داخل Settings → Environment Variables.
4. من https://www.linkedin.com/developers/apps أنشئ تطبيقًا، فعّل المنتجات والصلاحيات الرسمية للنشر، وضع الرابط `https://YOUR-DOMAIN/api/linkedin/callback` في OAuth Redirect URLs.
5. ضع `APP_URL=https://YOUR-DOMAIN` نفسه، ثم نفّذ إعادة نشر في Vercel.
6. عيّن `CRON_SECRET` سريًا مختلفًا عن `TOKEN_ENCRYPTION_KEY`، ثم اضبط أسرار GitHub Actions `PUBLIC_APP_URL` و`CRON_SECRET`. فعّل Workflow المجدول الموجود في `.github/workflows/publish.yml`.
7. افتح الرابط من هاتفك وسجل دخولك؛ من الإعدادات اربط LinkedIn وفعّل MFA. من المتصفح اختر «إضافة للشاشة الرئيسية» لتثبيت PWA.
8. أنشئ منشورًا، راجعه، **وافق عليه صراحةً**، ثم اختر اليوم والوقت بتوقيت الرياض. المجدول ينشره بعد ذلك تلقائيًا إذا ظل التفويض والصلاحيات والخادم صالحين.

## أمور مهمة قبل النشر

- الخدمة لا تطلب كلمة مرور LinkedIn، ولا ترسل محتوى دون موافقة.
- توليد النصوص يحتاج `OPENAI_API_KEY` (قد يترتب عليه تكلفة).
- إنشاء MP4 اختياري عبر `SHOTSTACK_API_KEY` (رسوم وأرصدة محتملة). رفع الفيديو مباشرة إلى LinkedIn لم يُنفذ بعد.
- إحصاءات التفاعل تُستورد يدويًا من CSV؛ لا تظهر أرقام غير موجودة.
- إشعارات التطبيق الداخلية تعمل عند فتحه، أما إشعارات Push بعد إغلاقه فلم تُنفذ.
- المجدول المجاني قد يتأخر، وخطط الاستضافة المجانية لها حدود استهلاك.
- لا تُشارك أسرار Supabase أو OpenAI أو LinkedIn أو Shotstack داخل المحادثات.

للتفاصيل الفنية انظر **README_AR.md**، وللفحص المحلي نفّذ `npm run doctor && npm test && npm run build` بعد `npm install`.
