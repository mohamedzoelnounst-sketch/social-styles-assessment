import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

// Only the link types this app sends. (Password-recovery links would need their own page.)
const ALLOWED: EmailOtpType[] = ['email', 'signup', 'magiclink'];

/**
 * Landing route for the email-confirmation link.
 * It verifies the token_hash and signs the user in, in whatever browser or device opened the link
 * (no stored "code verifier" needed). Then /start sends them to the right step:
 * instructions (new user) → assessment (attempt in progress) → completed page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  if (token_hash && type && ALLOWED.includes(type)) {
    const { error } = await createClient().auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(`${origin}/start`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
