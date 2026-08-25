'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import GoogleIcon from '@/components/GoogleIcon';

interface Props {
  siteName: string;
  tagline?: string;
  bio: string;
  featured: { id: string; title: string }[];
  authed: boolean;
}

const TITLE_WORDS: string[] = [];
const TITLE_LAST = 'Aksaraku';
const FLOAT_WORDS: { t: string; top: string; right: string; size: number }[] = [];

interface Gate {
  title?: string;
}

export default function Landing({ siteName, tagline, bio, featured, authed }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [gate, setGate] = useState<Gate | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let onMove: ((e: MouseEvent) => void) | null = null;

    const ctx = gsap.context(() => {
      // Judul muncul huruf demi huruf
      gsap.set(['.kicker', '.hero-sub', '.hero-cta'], { opacity: 0, y: 22 });
      gsap.set('.hero-title .ch', { yPercent: 110 });
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .to('.kicker', { opacity: 1, y: 0, duration: 0.6 }, 0.1)
        .to(
          '.hero-title .ch',
          { opacity: 1, yPercent: 0, duration: 0.7, stagger: 0.03 },
          0.25
        )
        .fromTo(
          '.accent-line',
          { scaleX: 0 },
          { scaleX: 1, duration: 1, transformOrigin: 'left center' },
          0.55
        )
        .to('.hero-sub', { opacity: 1, y: 0, duration: 0.7 }, 0.75)
        .to('.hero-cta', { opacity: 1, y: 0, duration: 0.7 }, 0.9);

      // Kata-kata kecil melayang di latar
      gsap.utils.toArray<HTMLElement>('.float-word').forEach((el, i) => {
        gsap.to(el, {
          y: () => gsap.utils.random(-24, 24),
          x: () => gsap.utils.random(-14, 14),
          rotation: () => gsap.utils.random(-4, 4),
          duration: () => gsap.utils.random(3.5, 6),
          delay: i * 0.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      // Kata besar di belakang mengikuti gerakan kursor dengan lembut
      const bg = root.current?.querySelector<HTMLElement>('.bg-word');
      if (bg && root.current) {
        const xTo = gsap.quickTo(bg, 'x', { duration: 1.2, ease: 'power3' });
        const yTo = gsap.quickTo(bg, 'y', { duration: 1.2, ease: 'power3' });
        onMove = (e: MouseEvent) => {
          const r = root.current!.getBoundingClientRect();
          xTo(((e.clientX - r.left) / r.width - 0.5) * 44);
          yTo(((e.clientY - r.top) / r.height - 0.5) * 44);
        };
        root.current.addEventListener('mousemove', onMove);
      }

      // Bagian bawah muncul saat mulai terlihat di layar
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 48 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%' },
          }
        );
      });
    }, root);

    return () => {
      if (onMove && root.current) {
        root.current.removeEventListener('mousemove', onMove);
      }
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setGate(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function openPoem(p: { id: string; title: string }) {
    if (authed) {
      window.location.href = `/puisi/${p.id}`;
    } else {
      setGate({ title: p.title });
    }
  }

  function startReading() {
    if (authed) {
      window.location.href = '/puisi';
    } else {
      setGate({});
    }
  }

  return (
    <div className="landing" ref={root}>
      <span className="bg-word" aria-hidden>Aksaraku</span>
      {FLOAT_WORDS.map((w) => (
        <span
          key={w.t}
          aria-hidden
          className="float-word"
          style={{ top: w.top, right: w.right, fontSize: w.size }}
        >
          {w.t}
        </span>
      ))}

      <section className="hero">
        <h1 className="hero-title">
          {[...TITLE_WORDS, TITLE_LAST].map((w, wi) => (
            <span key={wi} className={`word${w === TITLE_LAST ? ' em' : ''}`}>
              {Array.from(w).map((c, ci) => (
                <span key={ci} className="ch">
                  {c}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div className="accent-line" />
        <p className="hero-sub">
          Kumpulan sajak dan puisi yang kutulis di sela hari.
        </p>
        <div className="hero-cta">
          <button type="button" className="btn btn-big" onClick={startReading}>
            Mulai membaca
          </button>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="featured reveal">
          <h2>Baru saja tertulis</h2>
          {featured.map((f) => (
            <button key={f.id} type="button" className="feat-row" onClick={() => openPoem(f)}>
              <span>{f.title}</span>
              <span className="arrow" aria-hidden>&rarr;</span>
            </button>
          ))}
        </section>
      )}

      <section className="about-teaser reveal">
        <h2>Di balik Aksaraku</h2>
        <p>{bio || 'Penulis belum menulis bio.'}</p>
        <a href="/tentang" className="text-link">Kenali penulisnya &rarr;</a>
      </section>

      {gate && (
        <div className="modal-backdrop" onClick={() => setGate(null)}>
          <div className="modal-card" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" type="button" aria-label="Tutup" onClick={() => setGate(null)}>
              X
            </button>
            <h3>{gate.title ? `Baca "${gate.title}"` : 'Selamat datang'}</h3>
            <p>
              {gate.title
                ? 'Sajak ini terbuka penuh untuk pembaca. Satu ketukan dengan Google, gratis.'
                : 'Setiap sajak menunggu pembacanya. Satu ketukan dengan Google untuk mulai.'}
            </p>
            <a className="btn google-btn" href="/api/auth/google">
              <GoogleIcon />
              Masuk dengan Google
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
