import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSafeRedirectPath } from '@/lib/auth/redirect';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const next = getSafeRedirectPath(searchParams.get('next'));
  const loginUrl = new URL('/login?error=verification', request.url);

  if (!code) return NextResponse.redirect(loginUrl);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(loginUrl);

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return NextResponse.redirect(loginUrl);

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('status')
    .eq('user_id', user.id)
    .maybeSingle();
  if (profileError || !profile) {
    await supabase.auth.signOut();
    return NextResponse.redirect(loginUrl);
  }
  if (profile.status === 'suspended') {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL('/account-suspended', request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
