import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import { isAdmin } from '@/lib/auth';
import { getPoems } from '@/lib/store';
import AdminPanel from '@/components/AdminPanel';

export const dynamic = 'force-dynamic';

export default async function Kelola() {
  if (!(await isAdmin())) redirect('/');
  const poems = await getPoems();
  return (
    <div>
      <AdminNav active="/admin/kelola" />
      <div className="write-canvas">
        <AdminPanel poems={poems} />
      </div>
    </div>
  );
}
