import { createClient } from '@supabase/supabase-js';
import { requireEnv } from './config';

// Modern sb_secret_... keys are preferred. The legacy service role variable remains
// supported for existing installations. Never expose either key to browser code.
export function adminDb() {
  const secret=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('Missing server configuration: SUPABASE_SECRET_KEY');
  return createClient(requireEnv('NEXT_PUBLIC_SUPABASE_URL'),secret,{
    auth:{persistSession:false,autoRefreshToken:false}
  });
}
