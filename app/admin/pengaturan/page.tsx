import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import SettingsForm from '@/components/SettingsForm';
import { isAdmin, currentAdminEmail } from '@/lib/auth';
import { getSettings } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Pengaturan() {
  if (!(await isAdmin())) redirect('/');
  const [settings, email] = await Promise.all([getSettings(), currentAdminEmail()]);
  return (
    <div>
      <AdminNav active="/admin/pengaturan" />
      <h1 style={{ fontFamily: 'Georgia, serif' }}>Pengaturan</h1>
      <SettingsForm initial={settings} />

      <div className="admin-form">
        <h3 style={{ margin: 0, fontFamily: 'Georgia, serif' }}>Akun admin</h3>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>
          Masuk memakai akun Google: {email}. Email ini ditetapkan lewat variabel
          ADMIN_EMAIL di file .env — ganti di sana bila ingin memindahkan peran admin.
        </p>
      </div>

      <p className="hint">
        Setelah mengubah pengaturan, perubahan langsung tampil di seluruh situs.{' '}
        <Link href="/">Lihat situs</Link>
      </p>
    </div>
  );
}
