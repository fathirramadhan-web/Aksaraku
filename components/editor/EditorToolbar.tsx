'use client';
import { useState, type ReactElement } from 'react';

export type Cmd =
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

export const HIGHLIGHT_COLORS = [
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

const INLINE_TOOLS = [
  { label: 'B', title: 'Tebal', cmd: 'bold' },
  { label: 'i', title: 'Miring', cmd: 'italic' },
  { label: 'U', title: 'Garis bawah', cmd: 'underline' },
  { label: '\u2197', title: 'Sisip link', cmd: 'createLink' },
];

const ALIGN_TOOLS: {
  title: string;
  icon: ReactElement;
  value: 'left' | 'center' | 'right' | 'justify';
}[] = [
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

// Toolbar muncul saat teks diblok. Semua aksi didelegasikan lewat onExec.
export default function EditorToolbar({ onExec }: { onExec: (c: Cmd) => void }) {
  const [openDrop, setOpenDrop] = useState<'size' | 'highlight' | 'align' | null>(null);

  return (
    <div className="rich-toolbar rich-toolbar-fixed" onMouseDown={(e) => e.preventDefault()}>
      {INLINE_TOOLS.map((t) => (
        <button
          key={t.cmd}
          type="button"
          title={t.title}
          onMouseDown={(e) => {
            e.preventDefault();
            setOpenDrop(null);
            if (t.cmd === 'createLink') onExec({ kind: 'link' });
            else onExec({ kind: 'inline', cmd: t.cmd });
          }}
        >
          {t.label}
        </button>
      ))}

      <span className="rich-toolbar-sep" />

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
                  onExec({ kind: 'fontSize', px: s.px });
                  setOpenDrop(null);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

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
                  onExec({ kind: 'highlight', color: c.value });
                  setOpenDrop(null);
                }}
              >
                <span style={{ background: c.value }} />
              </button>
            ))}
          </div>
        )}
      </div>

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
            {ALIGN_TOOLS.map((a) => (
              <button
                key={a.value}
                type="button"
                title={a.title}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onExec({ kind: 'align', value: a.value });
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
      <button type="button" title="Judul bab" onMouseDown={(e) => { e.preventDefault(); setOpenDrop(null); onExec({ kind: 'block', tag: 'h2' }); }}>
        H2
      </button>
      <button type="button" title="Kutipan" onMouseDown={(e) => { e.preventDefault(); setOpenDrop(null); onExec({ kind: 'block', tag: 'blockquote' }); }}>
        &ldquo;&rdquo;
      </button>
    </div>
  );
}
