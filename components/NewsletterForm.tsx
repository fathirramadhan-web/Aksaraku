'use client';

import { useState } from 'react';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'fail'>('idle');
  const [msg, setMsg] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setState('ok');
        setEmail('');
        setMsg('Terima kasih. Sajak baru akan dikirim ke emailmu.');
      } else {
        setState('fail');
        setMsg(data.error || 'Gagal mendaftar.');
      }
    } catch {
      setState('fail');
      setMsg('Gagal mendaftar.');
    }
  }

  return (
    <div className="newsletter">
      <h3 className="nl-title">Sajak baru langsung ke email</h3>
      <form className="nl-form" onSubmit={submit}>
        <input
          type="email"
          required
          placeholder="alamat@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Alamat email"
        />
        <button className="btn" type="submit" disabled={state === 'sending'}>
          {state === 'sending' ? 'Mendaftar...' : 'Langganan'}
        </button>
      </form>
      {msg && <p className={state === 'ok' ? 'ok' : 'err'}>{msg}</p>}
    </div>
  );
}
