'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Settings {
  siteName: string;
  tagline: string;
  bio: string;
}

export default function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [siteName, setSiteName] = useState(initial.siteName);
  const [tagline, setTagline] = useState(initial.tagline);
  const [bio, setBio] = useState(initial.bio);
  const [msg, setMsg] = useState<{ err?: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteName, tagline, bio }),
    });
    if (!res.ok) {
      setMsg({ err: true, text: 'Gagal menyimpan' });
      return;
    }
    setMsg({ text: 'Pengaturan tersimpan.' });
    router.refresh();
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <h3 style={{ margin: 0, fontFamily: 'Georgia, serif' }}>Identitas situs</h3>
      <label>
        Nama situs
        <input value={siteName} onChange={(e) => setSiteName(e.target.value)} required />
      </label>
      <label>
        Tagline
        <input value={tagline} onChange={(e) => setTagline(e.target.value)} />
      </label>
      <label>
        Bio penulis (tampil di halaman Tentang)
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          style={{ minHeight: 120 }}
        />
      </label>
      {msg && <p className={msg.err ? 'err' : 'ok'}>{msg.text}</p>}
      <button className="btn" type="submit">Simpan pengaturan</button>
    </form>
  );
}
