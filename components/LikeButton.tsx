'use client';
import { useState } from 'react';
import GoogleIcon from '@/components/GoogleIcon';

export default function LikeButton({
  poemId,
  initial,
  viewerName,
}: {
  poemId: string;
  initial: number;
  viewerName?: string | null;
}) {
  const [count, setCount] = useState(initial);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);

  async function like() {
    if (busy || liked) return;
    if (!viewerName) {
      window.location.href = '/api/auth/google';
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/poems/${poemId}/like`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      setCount(d.count);
      setLiked(true);
    }
    setBusy(false);
  }

  if (!viewerName) {
    return (
      <a className="like-btn" href="/api/auth/google">
        Suka ({count})
      </a>
    );
  }

  return (
    <button className={`like-btn${liked ? ' liked' : ''}`} onClick={like} disabled={busy || liked}>
      {liked ? `Disukai (${count})` : `Suka (${count})`}
    </button>
  );
}
