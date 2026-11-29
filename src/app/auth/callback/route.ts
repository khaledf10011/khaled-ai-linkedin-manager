import { NextResponse } from 'next/server';
import { serverAuth } from '@/lib/auth';
import { appUrl } from '@/lib/config';

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code');

  if (code) {
    const supabase = await serverAuth();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${appUrl()}/`);
  }

  return NextResponse.redirect(`${appUrl()}/login?link=expired`);
}
