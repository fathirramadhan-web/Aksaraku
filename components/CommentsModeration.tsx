'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface CommentRow {
  id: string;
  poemId: string;
  author: string;
  body: string;
  createdAt: string;
  poemTitle: string;
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function CommentsModeration({ comments }: { comments: CommentRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function del(id: string) {
    setBusyId(id);
    await fetch(`/api/comments/${id}`, { method: 'DELETE' });
    setBusyId(null);
    router.refresh();
  }

  if (comments.length === 0) {
    return <p className="empty">Belum ada komentar.</p>;
  }

  return (
    <div className="admin-list">
      {comments.map((c) => (
        <div key={c.id} className="admin-item">
          <div>
            <span className="author">{c.author}</span>
            <span className="when">{fmt(c.createdAt)}</span>
            <div>di "{c.poemTitle}"</div>
            <div>{c.body}</div>
          </div>
          <div className="actions">
            <button
              className="btn btn-secondary"
              type="button"
              disabled={busyId === c.id}
              onClick={() => del(c.id)}
            >
              Hapus
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
