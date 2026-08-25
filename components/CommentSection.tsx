'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Comment {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function CommentSection({
  poemId,
  comments,
  viewerName,
}: {
  poemId: string;
  comments: Comment[];
  viewerName?: string | null;
}) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [err, setErr] = useState('');

  if (!viewerName) {
    return (
      <section className="comments">
        <h3>Komentar ({comments.length})</h3>
        {comments.map((c) => (
          <div key={c.id} className="comment">
            <span className="author">{c.author}</span>
            <span className="when">{fmt(c.createdAt)}</span>
            <div>{c.body}</div>
          </div>
        ))}
        <p className="empty">
          <a href="/api/auth/google">Masuk dengan Google</a> untuk menulis komentar.
        </p>
      </section>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const res = await fetch(`/api/poems/${poemId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setErr(d.error || 'Gagal mengirim komentar');
      return;
    }
    setBody('');
    router.refresh();
  }

  return (
    <section className="comments">
      <h3>Komentar ({comments.length})</h3>
      {comments.map((c) => (
        <div key={c.id} className="comment">
          <span className="author">{c.author}</span>
          <span className="when">{fmt(c.createdAt)}</span>
          <div>{c.body}</div>
        </div>
      ))}
      <form className="comment-form" onSubmit={submit}>
        <textarea
          placeholder={`Menulis komentar sebagai ${viewerName}...`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
        />
        {err && <p className="err">{err}</p>}
        <button className="btn" type="submit">Kirim</button>
      </form>
    </section>
  );
}
