'use client';
import { useEffect } from 'react';

// Mencatat satu kali pembacaan per muat halaman.
export default function ViewTracker({ poemId }: { poemId: string }) {
  useEffect(() => {
    fetch(`/api/poems/${poemId}/view`, { method: 'POST' }).catch(() => {});
  }, [poemId]);
  return null;
}
