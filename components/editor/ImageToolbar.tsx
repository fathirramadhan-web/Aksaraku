'use client';

export type ImgSize = 'default' | 'large' | 'full';

// Toolbar yang muncul di atas gambar terpilih.
export default function ImageToolbar({
  top,
  size,
  onSize,
  onDelete,
}: {
  top: number;
  size: ImgSize;
  onSize: (s: ImgSize) => void;
  onDelete: () => void;
}) {
  return (
    <div className="img-toolbar" style={{ top }}>
      <button
        type="button"
        title="Ukuran standar"
        className={size === 'default' ? 'active' : ''}
        onClick={() => onSize('default')}
      >
        <span className="rect" aria-hidden />
      </button>
      <button
        type="button"
        title="Lebar konten"
        className={size === 'large' ? 'active' : ''}
        onClick={() => onSize('large')}
      >
        <span className="rect wide" aria-hidden />
      </button>
      <button
        type="button"
        title="Full layar"
        className={size === 'full' ? 'active' : ''}
        onClick={() => onSize('full')}
      >
        <span className="rect full" aria-hidden />
      </button>
      <span className="rich-toolbar-sep" />
      <button type="button" title="Hapus gambar" onClick={onDelete}>
        Hapus
      </button>
    </div>
  );
}
