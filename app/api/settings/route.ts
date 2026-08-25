import { NextRequest, NextResponse } from 'next/server';
import { getSettings, saveSettings } from '@/lib/store';
import { isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json(await getSettings());
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const saved = await saveSettings({
    siteName: typeof body.siteName === 'string' ? body.siteName : undefined,
    tagline: typeof body.tagline === 'string' ? body.tagline : undefined,
    bio: typeof body.bio === 'string' ? body.bio : undefined,
  });
  return NextResponse.json(saved);
}
