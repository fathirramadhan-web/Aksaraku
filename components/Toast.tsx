'use client';
import { useEffect } from 'react';

export interface ToastData {
  kind: 'ok' | 'fail';
  text: string;
}

export default function Toast({ toast, onClose }: { toast: ToastData | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3200);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;
  return (
    <div className={`toast ${toast.kind === 'ok' ? 'toast-ok' : 'toast-fail'}`} role="status">
      <span className="toast-dot" aria-hidden>{toast.kind === 'ok' ? '\u2713' : '!'}</span>
      {toast.text}
    </div>
  );
}
