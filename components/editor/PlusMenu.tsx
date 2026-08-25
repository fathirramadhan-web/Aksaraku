'use client';
import { useState } from 'react';

export const PLUS_ITEMS: { label: string; hint: string; kind: string }[] = [
  { label: 'Gambar dari perangkat', hint: '', kind: 'imageFile' },
  { label: 'Gambar dari URL', hint: '', kind: 'imageUrl' },
  { label: 'Video YouTube', hint: '', kind: 'youtube' },
  { label: 'Kode', hint: '< >', kind: 'code' },
  { label: 'Judul bab', hint: 'H2', kind: 'h2' },
  { label: 'Sub-judul', hint: 'H3', kind: 'h3' },
  { label: 'Kutipan', hint: '" "', kind: 'blockquote' },
  { label: 'Garis pemisah', hint: '\u2014', kind: 'hr' },
];

// Menu tombol "+" mengikuti posisi caret. Aksi didelegasikan lewat onSelect(kind).
export default function PlusMenu({
  open,
  top,
  onToggle,
  onSelect,
}: {
  open: boolean;
  top: number | null;
  onToggle: () => void;
  onSelect: (kind: string) => void;
}) {
  return (
    <>
      <button
        type="button"
        className={`rich-plus${open ? ' open' : ''}`}
        title={open ? 'Tutup menu' : 'Tambahkan'}
        style={top !== null ? { top } : undefined}
        onClick={onToggle}
      >
        {open ? '\u00D7' : '+'}
      </button>
      {open && (
        <div className="rich-plus-menu" style={top !== null ? { top } : undefined}>
          {PLUS_ITEMS.map((it) => (
            <button key={it.label} type="button" onClick={() => onSelect(it.kind)}>
              <span>{it.label}</span>
              {it.hint && <em>{it.hint}</em>}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
