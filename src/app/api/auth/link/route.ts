import { serverAuth } from '@/lib/auth';
import { appUrl, requireEnv } from '@/lib/config';
import { apiError, json, requireSameOrigin } from '@/lib/http';
import { z } from 'zod';

const input = z.object({ email: z.email().max(254) });

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const { email } = input.parse(await request.json());

    if (email.toLowerCase() !== requireEnv('OWNER_EMAIL').trim().toLowerCase()) {
      return json({ ok: true });
    }

    const supabase = await serverAuth();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${appUrl()}/auth/callback`,
      },
    });

    if (error) {
      if (error.status === 429) {
        return json({ error: 'انتظر قليلًا قبل طلب رابط جديد.' }, 429);
      }
      return json({ error: 'تعذر إرسال رابط الدخول. حاول مرة أخرى لاحقًا.' }, 503);
    }

    return json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
