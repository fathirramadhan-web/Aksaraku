'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function SearchBar({ initial = '' }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form
      className="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/puisi?q=${encodeURIComponent(q.trim())}` : '/puisi');
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari sajak..."
      />
      <button type="submit">Cari</button>
    </form>
  );
}
