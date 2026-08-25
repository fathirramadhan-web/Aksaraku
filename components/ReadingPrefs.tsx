'use client';

import { useEffect, useState } from 'react';

// Mode baca: tema (terang/sepia/gelap) dan ukuran font.
// Tersimpan di localStorage, diterapkan ke <html> via atribut data-theme & data-font.
type Theme = 'terang' | 'sepia' | 'gelap';

const THEMES: Theme[] = ['terang', 'sepia', 'gelap'];

export default function ReadingPrefs() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('terang');
  const [font, setFont] = useState(100);

  useEffect(() => {
    const t = (localStorage.getItem('ak_theme') as Theme) || 'terang';
    const f = parseInt(localStorage.getItem('ak_font') || '100', 10);
    if (THEMES.includes(t)) setTheme(t);
    if (!isNaN(f)) setFont(f);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ak_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--read-font-scale', String(font / 100));
    localStorage.setItem('ak_font', String(font));
  }, [font]);

  return (
    <div className="read-prefs">
      <button
        type="button"
        className="pill-btn read-prefs-btn"
        aria-label="Pengaturan baca"
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      </button>
      {open && (
        <div className="read-prefs-panel" role="dialog" aria-label="Mode baca">
          <div className="rp-row">
            <span className="rp-label">Tema</span>
            <div className="rp-themes">
              {THEMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`rp-theme-btn ${t} ${theme === t ? 'active' : ''}`}
                  onClick={() => setTheme(t)}
                  title={t}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="rp-row">
            <span className="rp-label">Huruf</span>
            <div className="rp-font">
              <button type="button" onClick={() => setFont((f) => Math.max(85, f - 10))} aria-label="Perkecil huruf">A-</button>
              <span>{font}%</span>
              <button type="button" onClick={() => setFont((f) => Math.min(140, f + 10))} aria-label="Perbesar huruf">A+</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
