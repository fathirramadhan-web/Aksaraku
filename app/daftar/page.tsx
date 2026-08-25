import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Pendaftaran manual sudah ditutup: masuk hanya lewat Google.
export default function DaftarPage() {
  redirect('/');
}
