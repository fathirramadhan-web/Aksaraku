import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import CommentsModeration from '@/components/CommentsModeration';
import { isAdmin } from '@/lib/auth';
import { getAllComments } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function ModerasiKomentar() {
  if (!(await isAdmin())) redirect('/');
  const comments = await getAllComments();
  return (
    <div>
      <AdminNav active="/admin/komentar" />
      <h1 style={{ fontFamily: 'Georgia, serif' }}>Moderasi komentar</h1>
      <p style={{ color: 'var(--muted)', fontSize: 14 }}>
        Hapus komentar yang tidak pantas. Pembaca melihat hanya komentar yang tersisa.
      </p>
      <CommentsModeration comments={comments} />
    </div>
  );
}
