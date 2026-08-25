import { NextRequest, NextResponse } from 'next/server';
import { upsertGoogleReader } from '@/lib/store';
import { resolveRole, signToken } from '@/lib/auth';

export const runtime = 'nodejs';

const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo';

function redirectUri(req: NextRequest) {
  const base = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;
  return `${base}/api/auth/google/callback`;
}

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const stateCookie = req.cookies.get('oauth_state')?.value;

  if (!clientId || !clientSecret || !code || !state || !stateCookie || state !== stateCookie) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  try {
    const tokenRes = await fetch(GOOGLE_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri(req),
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) throw new Error('token exchange gagal');
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    if (!access_token) throw new Error('access_token kosong');

    const infoRes = await fetch(GOOGLE_USERINFO, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!infoRes.ok) throw new Error('userinfo gagal');
    const info = (await infoRes.json()) as {
      sub: string;
      email?: string;
      name?: string;
    };

    const email = (info.email || `${info.sub}@google`).toLowerCase();
    const reader = await upsertGoogleReader({
      googleId: info.sub,
      email,
      name: info.name || '',
      role: resolveRole(email),
    });

    const token = await signToken({
      uid: reader.uid,
      name: reader.name,
      role: reader.role,
    });
    const base = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;
    // Admin masuk langsung ke dashboard-nya; pembaca ke daftar sajak.
    const dest = reader.role === 'admin' ? '/admin' : '/puisi';
    const res = NextResponse.redirect(`${base}${dest}`);
    res.cookies.set('session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.set('oauth_state', '', { path: '/', maxAge: 0 });
    return res;
  } catch {
    return NextResponse.redirect(new URL('/', req.url));
  }
}
