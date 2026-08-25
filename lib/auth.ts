import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const SECRET = process.env.AUTH_SECRET || 'dev-only-insecure-secret-change-me';
const secret = new TextEncoder().encode(SECRET);

// Satu-satunya email Google yang ditetapkan sebagai admin situs.
export function resolveRole(email: string): 'admin' | 'reader' {
  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase();
  return adminEmail && email.toLowerCase() === adminEmail ? 'admin' : 'reader';
}

// Email admin yang sedang masuk (untuk ditampilkan di Pengaturan).
export async function currentAdminEmail(): Promise<string | null> {
  const c = await getClaims();
  if (!c || c.role !== 'admin') return null;
  const { findReaderById } = await import('./store');
  const r = await findReaderById(c.uid);
  return r?.username ?? null;
}

/* ---------- Token & sesi ---------- */

export interface SessionClaims {
  uid: string;
  name: string;
  role: 'admin' | 'reader';
}

export async function signToken(claims: SessionClaims): Promise<string> {
  return await new SignJWT({ ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
}

async function getClaims(): Promise<SessionClaims | null> {
  const token = (await cookies()).get('session')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (
      typeof payload.uid !== 'string' ||
      (payload.role !== 'admin' && payload.role !== 'reader')
    ) {
      return null;
    }
    return {
      uid: payload.uid,
      name: typeof payload.name === 'string' ? payload.name : '',
      role: payload.role as 'admin' | 'reader',
    };
  } catch {
    return null;
  }
}

// Sesi apa pun (pembaca atau admin).
export async function getSession(): Promise<SessionClaims | null> {
  return getClaims();
}

export async function isAuthed(): Promise<boolean> {
  return (await getClaims()) !== null;
}

export async function isAdmin(): Promise<boolean> {
  return (await getClaims())?.role === 'admin';
}
