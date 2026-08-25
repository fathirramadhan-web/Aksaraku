import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import { isAdmin } from '@/lib/auth';
import { getPoems, getAllComments, allLikes, allViews } from '@/lib/store';

export const dynamic = 'force-dynamic';

function fmt(d: string) {
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function readMinutes(body: string) {
  const w = body.trim() ? body.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(w / 200));
}

export default async function Dashboard() {
  if (!(await isAdmin())) redirect('/');
  const [poems, comments, likes, views] = await Promise.all([
    getPoems(),
    getAllComments(),
    allLikes(),
    allViews(),
  ]);

  const totalViews = Object.values(views).reduce((a, b) => a + b, 0);
  const totalLikes = Object.values(likes).reduce((a, b) => a + b, 0);

  const top = [...poems]
    .sort((a, b) => (views[b.id] ?? 0) - (views[a.id] ?? 0))
    .slice(0, 5);

  return (
    <div>
      <AdminNav active="/admin" />
      <div className="page-head">
        <h1>Dashboard</h1>
        <form method="post" action="/api/auth/logout">
          <button className="btn btn-secondary" type="submit">Keluar</button>
        </form>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-num">{poems.length}</div>
          <div className="stat-label">Sajak</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{totalViews}</div>
          <div className="stat-label">Total dibaca</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{totalLikes}</div>
          <div className="stat-label">Suka</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{comments.length}</div>
          <div className="stat-label">Komentar</div>
        </div>
      </div>

      <section className="dash-section">
        <h3>Sajak terpopuler</h3>
        {top.length === 0 ? (
          <p className="empty">Belum ada data. Tulis sajak pertamamu di menu Kelola.</p>
        ) : (
          top.map((p) => (
            <div key={p.id} className="admin-item">
              <div>
                <strong>{p.title}</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {views[p.id] ?? 0} dibaca | {likes[p.id] ?? 0} suka |{' '}
                  {readMinutes(p.body)} mnt baca | {fmt(p.createdAt)}
                </div>
              </div>
              <a className="btn btn-secondary" href={`/puisi/${p.id}`}>
                Lihat
              </a>
            </div>
          ))
        )}
      </section>

      <p className="hint">
        Menu di atas: Kelola untuk menulis dan mengedit sajak, Komentar untuk
        moderasi, Pengaturan untuk identitas situs.
      </p>
    </div>
  );
}
