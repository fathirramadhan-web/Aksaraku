import Link from 'next/link';

export default function AdminNav({ active }: { active: string }) {
  const items = [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/kelola', label: 'Kelola' },
    { href: '/admin/komentar', label: 'Komentar' },
    { href: '/admin/pengaturan', label: 'Pengaturan' },
  ];
  return (
    <nav className="admin-nav">
      {items.map((it) => (
        <Link key={it.href} href={it.href} className={active === it.href ? 'active' : ''}>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
