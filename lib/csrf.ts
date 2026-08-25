// Proteksi CSRF sederhana untuk API yang mengubah data:
// verifikasi header Origin (bila ada) sama dengan host request.
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser client (curl dsb.) - tetap dilindungi auth/rate limit
  const host = req.headers.get('host');
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
