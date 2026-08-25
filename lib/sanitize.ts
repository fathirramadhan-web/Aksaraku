// Sanitasi HTML sederhana tanpa dependensi eksternal.
// Mengizinkan tag & atribut aman untuk konten sajak, membuang sisanya.

const ALLOWED_TAGS: Record<string, string[]> = {
  p: ['style'],
  br: [],
  b: [],
  strong: [],
  i: [],
  em: [],
  u: [],
  s: [],
  h2: ['style'],
  h3: ['style'],
  blockquote: ['style'],
  hr: [],
  pre: [],
  code: [],
  span: ['style'],
  mark: ['style'],
  div: ['style'],
  img: ['src', 'alt'],
  figure: ['class', 'style'],
  figcaption: [],
};

export function sanitizePoemHtml(input: string): string {
  if (typeof input !== 'string' || input.length > 200000) return '';

  let cleaned = input
    // Atribut contenteditable tidak boleh lolos ke halaman baca
    // (menyebabkan caption/gambar tampak seperti kotak editable di sisi pembaca).
    .replace(/\scontenteditable="[^"]*"/gi, '')
    .replace(/\scontenteditable(?![:=])/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(object|embed|form|input|button|textarea|select|link|meta)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(object|embed|form|input|button|textarea|select|link|meta)[^>]*\/?>/gi, '');

  // iframe hanya diizinkan untuk embed YouTube resmi
  cleaned = cleaned.replace(/<iframe([^>]*)>[\s\S]*?<\/iframe>/gi, (_m, attrStr: string) => {
    const src = attrStr.match(/src\s*=\s*"([^"]*)"/i)?.[1] ?? '';
    const ok = /^https:\/\/(www\.)?(youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/)/i.test(src);
    if (!ok) return '';
    return `<iframe src="${src}" frameborder="0" allowfullscreen loading="lazy"></iframe>`;
  });
  cleaned = cleaned.replace(/<(?!\/?iframe\b)[a-z]+[^>]*>\s*<\/iframe>/gi, '');

  // Tag yang diizinkan dipertahankan dengan atribut tersaring
  for (const [tag, attrs] of Object.entries(ALLOWED_TAGS)) {
    if (attrs.length > 0) {
      cleaned = cleaned.replace(new RegExp(`<${tag}([^>]*)>`, 'gi'), (_m, attrStr: string) => {
        const keep: string[] = [];
        for (const a of attrs) {
          const m = attrStr.match(new RegExp(`${a}\\s*=\\s*"([^"]*)"`, 'i'))
            || attrStr.match(new RegExp(`${a}\\s*=\\s*'([^']*)'`, 'i'));
          if (m) {
            let val = m[1];
            if (a === 'src') {
              if (!/^https?:\/\//i.test(val) && !/^data:image\//i.test(val)) continue;
              val = val.replace(/"/g, '&quot;');
            }
            if (a === 'style') {
              // Hanya properti visual yang aman
              const allowedProps = [
                'font-size', 'background-color', 'color', 'text-align',
                'font-style', 'font-weight', 'text-decoration',
              ];
              const keptStyles = val
                .split(';')
                .map((s) => s.trim())
                .filter(Boolean)
                .filter((s) => {
                  const prop = s.split(':')[0].trim().toLowerCase();
                  return allowedProps.includes(prop);
                })
                .join('; ');
              if (!keptStyles) continue;
              val = keptStyles;
            }
            keep.push(`${a}="${val}"`);
          }
        }
        return `<${tag}${keep.length ? ' ' + keep.join(' ') : ''}>`;
      });
    }
  }

  // Buang semua tag yang tidak ada di daftar putih (iframe sudah difilter di atas)
  const allowed = new RegExp(
    `</?(?!(${Object.keys(ALLOWED_TAGS).join('|')}|iframe)\\b)[a-z][^>]*>`,
    'gi'
  );
  let out = cleaned.replace(allowed, '');

  // Buang event handler dan javascript: pada apapun yang tersisa
  out = out
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/javascript:/gi, '');

  return out.trim();
}

// Ubah HTML tersanitasi menjadi teks polos (untuk kutipan/pencarian/waktu baca).
export function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h2|h3|blockquote|div|pre)>/gi, '\n\n')
    .replace(/<hr\s*\/?>/gi, '\n---\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}
