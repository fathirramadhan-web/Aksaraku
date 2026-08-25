'use client';
import { useEffect, useRef, useState, type ReactElement } from 'react';

interface Props {
  initialTitle?: string;
  initialBody?: string;
  onTitleChange: (t: string) => void;
  onBodyChange: (html: string) => void;
}

type Cmd =
  | { kind: 'inline'; cmd: string }
  | { kind: 'block'; tag: string }
  | { kind: 'fontSize'; px: number }
  | { kind: 'highlight'; color: string }
  | { kind: 'align'; value: 'left' | 'center' | 'right' | 'justify' }
  | { kind: 'link' }
  | { kind: 'hr' }
  | { kind: 'code' }
  | { kind: 'youtube' }
  | { kind: 'imageFile' }
  | { kind: 'imageUrl' };

const HIGHLIGHT_COLORS = [
  { name: 'Kuning', value: '#fff176' },
  { name: 'Hijau', value: '#a5d6a7' },
  { name: 'Biru', value: '#90caf9' },
  { name: 'Pink', value: '#f48fb1' },
  { name: 'Oranye', value: '#ffcc80' },
];

const FONT_SIZES = [
  { label: 'Kecil', px: 16 },
  { label: 'Normal', px: 20 },
  { label: 'Besar', px: 26 },
  { label: 'Raksasa', px: 34 },
];

export default function RichEditor({
  initialTitle = '',
  initialBody = '',
  onTitleChange,
  onBodyChange,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const applyingRef = useRef(false);
  const [toolbar, setToolbar] = useState<{ x: number; y: number } | null>(null);
  const [plusOpen, setPlusOpen] = useState(false);
  const [caretTop, setCaretTop] = useState<number | null>(null);
  const [openDrop, setOpenDrop] = useState<'size' | 'highlight' | 'align' | null>(null);
  const [selectedImg, setSelectedImg] = useState<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState<'default' | 'large' | 'full'>('default');
  const [promptState, setPromptState] = useState<
    null | { type: 'youtube' | 'imageUrl' | 'link'; value: string }
  >(null);
  // Modal pemberitahuan yang proper (pengganti alert)
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = initialBody;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function sync() {
    if (editorRef.current) onBodyChange(editorRef.current.innerHTML);
  }

  function saveSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  }

  function setImageSize(size: 'default' | 'large' | 'full') {
    if (!selectedImg) return;
    const host = (selectedImg.closest('figure') as HTMLElement) ?? selectedImg;
    host.classList.remove('fig-large', 'fig-full', 'img-large', 'img-full');
    if (size === 'large') host.classList.add('fig-large');
    if (size === 'full') host.classList.add('fig-full');
    setImgSize(size);
    sync();
  }

  function refreshToolbar() {
    // Selama perintah format dijalankan, seleksi "bergetar" — abaikan.
    if (applyingRef.current) return;
    const sel = window.getSelection();
    // Toolbar hanya muncul jika ada TEKS yang benar-benar diblok
    // (kursor berkedip tanpa blok = tidak muncul).
    if (!sel || sel.isCollapsed || sel.toString().trim() === '' || !editorRef.current) {
      setToolbar(null);
      updateCaret();
      return;
    }
    const range = sel.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) {
      setToolbar(null);
      return;
    }
    saveSelection();
    // Bar tetap: posisi tak dipakai, cukup tandai bahwa ada blok teks.
    setToolbar({ x: 0, y: 0 });
  }

  function updateCaret() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) return;
    const host = editorRef.current.getBoundingClientRect();
    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    range.insertNode(marker);
    const top = marker.getBoundingClientRect().top - host.top;
    marker.remove();
    editorRef.current.normalize();
    setCaretTop(Math.max(Math.round(top), 0));
  }

  useEffect(() => {
    document.addEventListener('selectionchange', refreshToolbar);
    return () => document.removeEventListener('selectionchange', refreshToolbar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function exec(c: Cmd) {
    restoreSelection();
    applyingRef.current = true;
    try {
      applyCmd(c);
    } finally {
      // Tahan sebentar: event selectionchange dari browser datang belakangan.
      setTimeout(() => {
        applyingRef.current = false;
      }, 120);
    }
    sync();
    refreshToolbar();
  }

  function applyCmd(c: Cmd) {
    switch (c.kind) {
      case 'inline':
        document.execCommand(c.cmd);
        break;
      case 'block': {
        const sel = window.getSelection();
        const inBlock = sel?.anchorNode?.parentElement?.closest(
          `${c.tag},h2,h3,blockquote,pre`
        );
        document.execCommand(
          'formatBlock',
          false,
          inBlock?.tagName.toLowerCase() === c.tag ? 'p' : c.tag
        );
        break;
      }
      case 'fontSize': {
        // Trik standar: terapkan ukuran 7 (paling besar) lalu petakan ke px target.
        // execCommand MENGGANTI ukuran lama, tidak menumpuk.
        document.execCommand('styleWithCSS', true);
        document.execCommand('fontSize', false, '7');
        document.execCommand('styleWithCSS', false);
        const root = editorRef.current;
        if (root) {
          root.querySelectorAll<HTMLElement>('span[style], font[size]').forEach((el) => {
            const isMarker =
              el.style.fontSize === 'xxx-large' || el.getAttribute('size') === '7';
            if (!isMarker) return;
            el.style.fontSize = `${c.px}px`;
            el.removeAttribute('size');
          });
          root.normalize();
        }
        break;
      }
      case 'highlight': {
        // hiliteColor mengganti warna sorot lama pada blok yang sama.
        document.execCommand('styleWithCSS', true);
        document.execCommand('hiliteColor', false, c.color);
        document.execCommand('styleWithCSS', false);
        // Penting: keluarkan kursor dari dalam elemen sorotan — pindahkan ke
        // tepi LUAR setelah span/mark terakhir, agar ketikan baru & blok baru
        // tidak ikut tersorot.
        const sel2 = window.getSelection();
        if (sel2 && sel2.rangeCount > 0 && editorRef.current) {
          let node: Node | null = sel2.getRangeAt(0).startContainer;
          if (node.nodeType === 3) node = node.parentElement; // text -> element
          const marked = (node as HTMLElement | null)?.closest('mark,span[style*="background"]');
          const root = editorRef.current;
          if (marked) {
            // Buat rentang kosong tepat SETELAH elemen sorotan
            const after = document.createRange();
            after.setStartAfter(marked);
            after.collapse(true);
            // Pastikan berada di dalam paragraf (bukan sesudah root)
            if (root.contains(after.startContainer)) {
              sel2.removeAllRanges();
              sel2.addRange(after);
            }
          }
        }
        break;
      }
      case 'align':
        document.execCommand(
          'justify' + c.value.charAt(0).toUpperCase() + c.value.slice(1)
        );
        break;
      case 'hr':
        document.execCommand('insertHorizontalRule');
        break;
      case 'code': {
        const text = window.getSelection()?.toString() || '';
        document.execCommand(
          'insertHTML',
          false,
          `<pre><code>${text || '// kode'}</code></pre><p><br/></p>`
        );
        break;
      }
      case 'youtube':
      case 'imageUrl':
      case 'link':
        setPlusOpen(false);
        setPromptState({ type: c.kind, value: '' });
        return;
      case 'imageFile':
        setPlusOpen(false);
        fileRef.current?.click();
        return;
    }
    sync();
    refreshToolbar();
  }

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({
          title: 'Gagal mengunggah',
          text: d.error || 'Coba gambar lain atau gunakan URL gambar.',
        });
        return;
      }
      editorRef.current?.focus();
      document.execCommand(
        'insertHTML',
        false,
        `<figure class="poem-fig" contenteditable="false"><img src="${d.url}" alt="ilustrasi" /><figcaption contenteditable="true" data-placeholder="Tulis caption..."></figcaption></figure><p><br/></p>`
      );
      sync();
    } finally {
      setUploading(false);
    }
  }

  function submitPrompt() {
    if (!promptState) return;
    const v = promptState.value.trim();
    if (!v) {
      setPromptState(null);
      return;
    }
    restoreSelection();
    if (promptState.type === 'youtube') {
      let id = '';
      const m =
        v.match(/(?:youtu\.be\/)([\w-]{6,})/) ||
        v.match(/(?:v=)([\w-]{6,})/) ||
        v.match(/embed\/([\w-]{6,})/);
      if (m) id = m[1];
      if (!id) {
        setNotice({
          title: 'URL tidak dikenali',
          text: 'Tempel tautan YouTube yang valid, misalnya https://youtube.com/watch?v=...',
        });
        return;
      }
      document.execCommand(
        'insertHTML',
        false,
        `<iframe src="https://www.youtube.com/embed/${id}" loading="lazy" allowfullscreen></iframe><p><br/></p>`
      );
    } else if (promptState.type === 'imageUrl') {
      document.execCommand(
        'insertHTML',
        false,
        `<figure class="poem-fig" contenteditable="false"><img src="${v}" alt="ilustrasi" /><figcaption contenteditable="true" data-placeholder="Tulis caption..."></figcaption></figure><p><br/></p>`
      );
    } else {
      document.execCommand('createLink', false, v);
    }
    sync();
    setPromptState(null);
  }

  const inlineTools: { label: string; title: string; cmd: string }[] = [
    { label: 'B', title: 'Tebal', cmd: 'bold' },
    { label: 'i', title: 'Miring', cmd: 'italic' },
    { label: 'U', title: 'Garis bawah', cmd: 'underline' },
    { label: '\u2197', title: 'Sisip link', cmd: 'createLink' },
  ];

  const plusItems: { label: string; hint: string; cmd: Cmd }[] = [
    { label: 'Gambar dari perangkat', hint: '', cmd: { kind: 'imageFile' } },
    { label: 'Gambar dari URL', hint: '', cmd: { kind: 'imageUrl' } },
    { label: 'Video YouTube', hint: '', cmd: { kind: 'youtube' } },
    { label: 'Kode', hint: '< >', cmd: { kind: 'code' } },
    { label: 'Judul bab', hint: 'H2', cmd: { kind: 'block', tag: 'h2' } },
    { label: 'Sub-judul', hint: 'H3', cmd: { kind: 'block', tag: 'h3' } },
    { label: 'Kutipan', hint: '" "', cmd: { kind: 'block', tag: 'blockquote' } },
    { label: 'Garis pemisah', hint: '\u2014', cmd: { kind: 'hr' } },
  ];

  const alignTools: { title: string; icon: ReactElement; value: 'left' | 'center' | 'right' | 'justify' }[] = [
    {
      title: 'Rata kiri',
      value: 'left',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden>
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="15" y2="12" /><line x1="3" y1="18" x2="18" y2="18" />
        </svg>
      ),
    },
    {
      title: 'Rata tengah',
      value: 'center',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden>
          <line x1="4" y1="6" x2="20" y2="6" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="5" y1="18" x2="19" y2="18" />
        </svg>
      ),
    },
    {
      title: 'Rata kanan',
      value: 'right',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden>
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="9" y1="12" x2="21" y2="12" /><line x1="6" y1="18" x2="21" y2="18" />
        </svg>
      ),
    },
    {
      title: 'Rata kiri-kanan',
      value: 'justify',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden>
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      ),
    },
  ];

  return (
    <div className="rich">
      <input
        className="rich-title"
        placeholder="Judul"
        defaultValue={initialTitle}
        onChange={(e) => onTitleChange(e.target.value)}
        maxLength={200}
      />
      <div className="rich-wrap">
        <button
          type="button"
          className={`rich-plus${plusOpen ? ' open' : ''}`}
          title={plusOpen ? 'Tutup menu' : 'Tambahkan'}
          style={caretTop !== null ? { top: caretTop } : undefined}
          onClick={() => setPlusOpen((v) => !v)}
        >
          {plusOpen ? '\u00D7' : '+'}
        </button>
        {plusOpen && (
          <div className="rich-plus-menu" style={caretTop !== null ? { top: caretTop } : undefined}>
            {plusItems.map((it) => (
              <button key={it.label} type="button" onClick={() => exec(it.cmd)}>
                <span>{it.label}</span>
                {it.hint && <em>{it.hint}</em>}
              </button>
            ))}
          </div>
        )}

        {toolbar && (
          <div
            className="rich-toolbar rich-toolbar-fixed"
            onMouseDown={(e) => e.preventDefault()}
          >
            {inlineTools.map((t) => (
              <button
                key={t.cmd}
                type="button"
                title={t.title}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setOpenDrop(null);
                  if (t.cmd === 'createLink') exec({ kind: 'link' });
                  else exec({ kind: 'inline', cmd: t.cmd });
                }}
              >
                {t.label}
              </button>
            ))}

            <span className="rich-toolbar-sep" />

            {/* Ukuran font */}
            <div className={`tb-dropdown${openDrop === 'size' ? ' open' : ''}`}>
              <button
                type="button"
                title="Ukuran font"
                className="tb-dd-btn"
                onClick={() => setOpenDrop(openDrop === 'size' ? null : 'size')}
              >
                {'A\u25BE'}
              </button>
              {openDrop === 'size' && (
                <div className="tb-dd-menu">
                  {FONT_SIZES.map((s) => (
                    <button
                      key={s.px}
                      type="button"
                      style={{ fontSize: Math.min(s.px, 22) }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        exec({ kind: 'fontSize', px: s.px });
                        setOpenDrop(null);
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Highlight multi-warna */}
            <div className={`tb-dropdown${openDrop === 'highlight' ? ' open' : ''}`}>
              <button
                type="button"
                title="Sorot teks"
                className="tb-dd-btn hl-btn"
                onClick={() => setOpenDrop(openDrop === 'highlight' ? null : 'highlight')}
              >
                <span className="hl-swatch" />
              </button>
              {openDrop === 'highlight' && (
                <div className="tb-dd-menu colors">
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.name}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        exec({ kind: 'highlight', color: c.value });
                        setOpenDrop(null);
                      }}
                    >
                      <span style={{ background: c.value }} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Perataan */}
            <div className={`tb-dropdown${openDrop === 'align' ? ' open' : ''}`}>
              <button
                type="button"
                title="Perataan"
                className="tb-dd-btn"
                onClick={() => setOpenDrop(openDrop === 'align' ? null : 'align')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden>
                  <line x1="3" y1="8" x2="17" y2="8" /><line x1="7" y1="16" x2="21" y2="16" />
                </svg>
              </button>
              {openDrop === 'align' && (
                <div className="tb-dd-menu">
                  {alignTools.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      title={a.title}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        exec({ kind: 'align', value: a.value });
                        setOpenDrop(null);
                      }}
                    >
                      {a.icon}
                      <span style={{ fontSize: 13 }}>{a.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="rich-toolbar-sep" />
            <button type="button" title="Judul bab" onMouseDown={(e) => { e.preventDefault(); setOpenDrop(null); exec({ kind: 'block', tag: 'h2' }); }}>
              H2
            </button>
            <button type="button" title="Kutipan" onMouseDown={(e) => { e.preventDefault(); setOpenDrop(null); exec({ kind: 'block', tag: 'blockquote' }); }}>
              &ldquo;&rdquo;
            </button>
          </div>
        )}

        <div
          className="rich-editor"
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => { sync(); refreshToolbar(); }}
          onKeyUp={(e) => { refreshToolbar(); if (['Enter', 'ArrowUp', 'ArrowDown'].includes(e.key)) updateCaret(); }}
          onMouseUp={refreshToolbar}
          onClick={(e) => {
            const t = e.target as HTMLElement;
            if (t instanceof HTMLImageElement) {
              editorRef.current?.querySelectorAll('.img-selected').forEach((el) => el.classList.remove('img-selected'));
              const host = t.closest('figure') ?? t;
              host.classList.add('img-selected');
              setSelectedImg(t);
            } else if (!t.closest('.img-toolbar')) {
              editorRef.current?.querySelectorAll('.img-selected').forEach((el) => el.classList.remove('img-selected'));
              setSelectedImg(null);
            }
          }}
          onBlur={(e) => {
            // Jangan tutup toolbar kalau fokus pindah ke tombol/panel milik editor
            // sendiri (dropdown ukuran, highlight, perataan, dsb).
            const next = e.relatedTarget as HTMLElement | null;
            if (next && (next.closest('.rich-toolbar') || next.closest('.img-toolbar'))) return;
            saveSelection();
            setTimeout(() => setToolbar(null), 150);
          }}
          data-placeholder="Mulai menulis sajakmu..."
        />

        {selectedImg && (
          <div className="img-toolbar" style={{ top: Math.max((selectedImg.offsetTop || 0) - 46, 0) }}>
            <button
              type="button"
              title="Alt text (deskripsi gambar)"
              onClick={() =>
                setNotice({ title: 'Alt text', text: 'Fitur alt text via modal. Gunakan menu ini untuk mengisi deskripsi.' })
              }
            >
              Alt text
            </button>
            {/* ... tombol ukuran & hapus tetap sama ... */}
            <button
              type="button"
              title="Ukuran standar"
              className={imgSize === 'default' ? 'active' : ''}
              onClick={() => setImageSize('default')}
            >
              <span className="rect" aria-hidden />
            </button>
            <button
              type="button"
              title="Lebar konten"
              className={imgSize === 'large' ? 'active' : ''}
              onClick={() => setImageSize('large')}
            >
              <span className="rect wide" aria-hidden />
            </button>
            <button
              type="button"
              title="Full layar"
              className={imgSize === 'full' ? 'active' : ''}
              onClick={() => setImageSize('full')}
            >
              <span className="rect full" aria-hidden />
            </button>
            <span className="rich-toolbar-sep" />
            <button
              type="button"
              title="Hapus gambar"
              onClick={() => {
                const fig = selectedImg.closest('figure');
                const target = fig ?? selectedImg;
                target.remove();
                setSelectedImg(null);
                sync();
              }}
            >
              Hapus
            </button>
          </div>
        )}

        {uploading && <div className="rich-uploading">Mengunggah gambar...</div>}

        {promptState && (
          <div className="modal-backdrop" onClick={() => setPromptState(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <h3>
                {promptState.type === 'youtube'
                  ? 'Tempel URL video YouTube'
                  : promptState.type === 'imageUrl'
                    ? 'Tempel URL gambar'
                    : 'Masukkan alamat link'}
              </h3>
              <input
                autoFocus
                className="rich-tags"
                value={promptState.value}
                placeholder={
                  promptState.type === 'youtube'
                    ? 'https://youtube.com/watch?v=...'
                    : promptState.type === 'imageUrl'
                      ? 'https://.../gambar.jpg'
                      : 'https://contoh.com'
                }
                onChange={(e) => setPromptState({ ...promptState, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submitPrompt();
                }}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button type="button" className="btn" onClick={submitPrompt}>Sisipkan</button>
                <button type="button" className="btn btn-secondary" onClick={() => setPromptState(null)}>Batal</button>
              </div>
            </div>
          </div>
        )}

        {notice && (
          <div className="modal-backdrop" onClick={() => setNotice(null)}>
            <div className="modal-card notice-modal" onClick={(e) => e.stopPropagation()}>
              <h3>{notice.title}</h3>
              <p>{notice.text}</p>
              <div className="confirm-actions">
                <button type="button" className="btn" onClick={() => setNotice(null)}>Mengerti</button>
              </div>
            </div>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
