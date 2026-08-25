'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RichEditor from '@/components/RichEditor';
import Toast, { type ToastData } from '@/components/Toast';

interface Poem {
  id: string;
  title: string;
  body: string;
  tags: string[];
  published: boolean;
}

export default function AdminPanel({ poems }: { poems: Poem[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [published, setPublished] = useState(true);
  const [msg, setMsg] = useState('');
  const [showList, setShowList] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState<{ id: string; judul: string } | null>(null);

  function reset() {
    setEditingId(null);
    setTitle('');
    setBody('');
    setPublished(true);
    setMsg('');
  }

  function edit(p: Poem) {
    setEditingId(null);
    setTimeout(() => {
      setEditingId(p.id);
      setTitle(p.title);
      setBody(p.body);
      setPublished(p.published);
      setMsg('');
      setShowList(false);
      window.scrollTo({ top: 0 });
    }, 0);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (!title.trim() || !body.trim()) {
      setMsg('Judul dan isi wajib diisi');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const payload = { title, body, tags: [], published };
      const res = editingId
        ? await fetch(`/api/poems/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await fetch('/api/poems', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setToast({ kind: 'fail', text: d.error || 'Gagal menyimpan sajak' });
        return;
      }
      setToast({
        kind: 'ok',
        text: editingId
          ? `Perubahan "${title.trim()}" tersimpan`
          : `"${title.trim()}" berhasil diterbitkan`,
      });
      reset();
      router.refresh();
    } catch {
      setToast({ kind: 'fail', text: 'Koneksi bermasalah. Coba lagi.' });
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(p: Poem) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/poems/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !p.published }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setToast({ kind: 'fail', text: d.error || 'Gagal mengubah status sajak' });
        return;
      }
      setToast({
        kind: 'ok',
        text: p.published
          ? `"${p.title}" disembunyikan menjadi draft`
          : `"${p.title}" kini tampil di publik`,
      });
      router.refresh();
    } catch {
      setToast({ kind: 'fail', text: 'Koneksi bermasalah. Coba lagi.' });
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!confirmDel) return;
    const { id, judul } = confirmDel;
    setConfirmDel(null);
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/poems/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setToast({ kind: 'fail', text: d.error || 'Gagal menghapus sajak' });
        return;
      }
      setToast({ kind: 'ok', text: `"${judul}" telah dihapus` });
      if (editingId === id) reset();
      router.refresh();
    } catch {
      setToast({ kind: 'fail', text: 'Koneksi bermasalah. Coba lagi.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      {confirmDel && (
        <div className="modal-backdrop" onClick={() => setConfirmDel(null)}>
          <div className="modal-card confirm-del" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
            <h3>Hapus sajak ini?</h3>
            <p>
              "{confirmDel.judul}" akan dihapus permanen. Tindakan ini tidak bisa
              dibatalkan.
            </p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmDel(null)}>
                Batal
              </button>
              <button type="button" className="btn btn-danger" onClick={doDelete}>
                Ya, hapus
              </button>
            </div>
          </div>
        </div>
      )}

      <form className="write-form" onSubmit={submit}>
        <RichEditor
          key={editingId ?? 'new'}
          initialTitle={title}
          initialBody={body}
          onTitleChange={setTitle}
          onBodyChange={setBody}
        />

        <div className="write-actions">
          <label className="write-publish">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            Tampilkan di publik
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? 'Menyimpan...' : editingId ? 'Simpan perubahan' : 'Terbitkan sajak'}
            </button>
            {editingId && (
              <button className="btn btn-secondary" type="button" onClick={reset}>
                Batal
              </button>
            )}
          </div>
        </div>
        {msg && <p className="err">{msg}</p>}
      </form>

      <hr className="write-divider" />
      <div className="write-list-head">
        <button type="button" className="btn btn-secondary" onClick={() => setShowList((v) => !v)}>
          {showList ? 'Sembunyikan daftar' : `Daftar sajak saya (${poems.length})`}
        </button>
      </div>
      {showList && (
        <div className="admin-list">
          {poems.map((p) => (
            <div key={p.id} className="admin-item">
              <div>
                <strong>{p.title}</strong>
                {!p.published && <span className="draft"> (draft)</span>}
              </div>
              <div className="actions">
                <button className="btn btn-secondary" type="button" onClick={() => edit(p)}>
                  Edit
                </button>
                <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => togglePublish(p)}>
                  {p.published ? 'Jadikan draft' : 'Terbitkan'}
                </button>
                <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => setConfirmDel({ id: p.id, judul: p.title })}>
                  Hapus
                </button>
              </div>
            </div>
          ))}
          {poems.length === 0 && <p className="empty">Belum ada sajak.</p>}
        </div>
      )}
    </div>
  );
}
