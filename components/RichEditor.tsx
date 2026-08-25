'use client';
import { useEffect, useRef, useState } from 'react';
import EditorToolbar, { type Cmd, HIGHLIGHT_COLORS } from './editor/EditorToolbar';
import PlusMenu from './editor/PlusMenu';
import ImageToolbar, { type ImgSize } from './editor/ImageToolbar';
import { UrlPromptModal, NoticeModal } from './editor/EditorModals';

interface Props {
  initialTitle?: string;
  initialBody?: string;
  onTitleChange: (t: string) => void;
  onBodyChange: (html: string) => void;
}

type PromptKind = 'youtube' | 'imageUrl' | 'link';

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
  const [toolbarVisible, setToolbarVisible] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [caretTop, setCaretTop] = useState<number | null>(null);
  const [selectedImg, setSelectedImg] = useState<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState<ImgSize>('default');
  const [promptState, useStatePrompt] = useState<null | { type: PromptKind; value: string }>(null);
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

  function setImageSize(size: ImgSize) {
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
    // Toolbar hanya muncul jika ada TEKS yang benar-benar diblok.
    if (!sel || sel.isCollapsed || sel.toString().trim() === '' || !editorRef.current) {
      setToolbarVisible(false);
      updateCaret();
      return;
    }
    const range = sel.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) {
      setToolbarVisible(false);
      return;
    }
    saveSelection();
    setToolbarVisible(true);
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
        document.execCommand('styleWithCSS', true);
        document.execCommand('hiliteColor', false, c.color);
        document.execCommand('styleWithCSS', false);
        // Keluarkan kursor dari elemen sorotan agar ketikan baru tidak ikut tersorot.
        const sel2 = window.getSelection();
        if (sel2 && sel2.rangeCount > 0 && editorRef.current) {
          let node: Node | null = sel2.getRangeAt(0).startContainer;
          if (node.nodeType === 3) node = node.parentElement;
          const marked = (node as HTMLElement | null)?.closest('mark,span[style*="background"]');
          const root = editorRef.current;
          if (marked) {
            const after = document.createRange();
            after.setStartAfter(marked);
            after.collapse(true);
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
        useStatePrompt({ type: c.kind, value: '' });
        return;
      case 'imageFile':
        setPlusOpen(false);
        fileRef.current?.click();
        return;
    }
    sync();
    refreshToolbar();
  }

  // Aksi menu "+" (label string dipetakan ke Cmd).
  function handlePlus(kind: string) {
    switch (kind) {
      case 'imageFile': return exec({ kind: 'imageFile' });
      case 'imageUrl': return exec({ kind: 'imageUrl' });
      case 'youtube': return exec({ kind: 'youtube' });
      case 'code': return exec({ kind: 'code' });
      case 'h2': return exec({ kind: 'block', tag: 'h2' });
      case 'h3': return exec({ kind: 'block', tag: 'h3' });
      case 'blockquote': return exec({ kind: 'block', tag: 'blockquote' });
      case 'hr': return exec({ kind: 'hr' });
    }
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
      useStatePrompt(null);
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
    useStatePrompt(null);
  }

  const PROMPT_META: Record<PromptKind, { title: string; placeholder: string }> = {
    youtube: { title: 'Tempel URL video YouTube', placeholder: 'https://youtube.com/watch?v=...' },
    imageUrl: { title: 'Tempel URL gambar', placeholder: 'https://.../gambar.jpg' },
    link: { title: 'Masukkan alamat link', placeholder: 'https://contoh.com' },
  };

  void HIGHLIGHT_COLORS; // diekspor ulang agar impor lama tetap jalan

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
        <PlusMenu
          open={plusOpen}
          top={caretTop}
          onToggle={() => setPlusOpen((v) => !v)}
          onSelect={handlePlus}
        />

        {toolbarVisible && <EditorToolbar onExec={exec} />}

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
              const fig = t.closest('figure') as HTMLElement | null;
              const cls = fig?.className ?? '';
              setImgSize(cls.includes('fig-full') ? 'full' : cls.includes('fig-large') ? 'large' : 'default');
            } else if (!t.closest('.img-toolbar')) {
              editorRef.current?.querySelectorAll('.img-selected').forEach((el) => el.classList.remove('img-selected'));
              setSelectedImg(null);
            }
          }}
          onBlur={(e) => {
            // Jangan tutup toolbar kalau fokus pindah ke panel milik editor sendiri.
            const next = e.relatedTarget as HTMLElement | null;
            if (next && (next.closest('.rich-toolbar') || next.closest('.img-toolbar'))) return;
            saveSelection();
            setTimeout(() => setToolbarVisible(false), 150);
          }}
          data-placeholder="Mulai menulis sajakmu..."
        />

        {selectedImg && (
          <ImageToolbar
            top={Math.max((selectedImg.offsetTop || 0) - 46, 0)}
            size={imgSize}
            onSize={setImageSize}
            onDelete={() => {
              const fig = selectedImg.closest('figure');
              const target = fig ?? selectedImg;
              target.remove();
              setSelectedImg(null);
              sync();
            }}
          />
        )}

        {uploading && <div className="rich-uploading">Mengunggah gambar...</div>}

        {promptState && (
          <UrlPromptModal
            title={PROMPT_META[promptState.type].title}
            placeholder={PROMPT_META[promptState.type].placeholder}
            value={promptState.value}
            onChange={(v) => useStatePrompt({ ...promptState, value: v })}
            onSubmit={submitPrompt}
            onClose={() => useStatePrompt(null)}
          />
        )}

        {notice && (
          <NoticeModal title={notice.title} text={notice.text} onClose={() => setNotice(null)} />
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
