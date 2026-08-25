'use client';
import type { ReactElement } from 'react';

// Modal generik untuk prompt URL (YouTube / gambar / link).
export function UrlPromptModal({
  title,
  placeholder,
  value,
  onChange,
  onSubmit,
  onClose,
}: {
  title: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <input
          autoFocus
          className="rich-tags"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSubmit();
          }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button type="button" className="btn" onClick={onSubmit}>Sisipkan</button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Batal</button>
        </div>
      </div>
    </div>
  );
}

// Modal pemberitahuan sederhana (pengganti alert).
export function NoticeModal({
  title,
  text,
  onClose,
}: {
  title: string;
  text: string;
  onClose: () => void;
}): ReactElement {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card notice-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="confirm-actions">
          <button type="button" className="btn" onClick={onClose}>Mengerti</button>
        </div>
      </div>
    </div>
  );
}
