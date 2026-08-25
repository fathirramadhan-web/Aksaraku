-- Skema Aksaraku untuk Supabase.
-- Jalankan di SQL Editor dashboard Supabase.

create table if not exists poems (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  tags text[] not null default '{}',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  poem_id uuid not null references poems(id) on delete cascade,
  author text not null,
  author_id text,
  body text not null,
  created_at timestamptz not null default now(),
  approved boolean not null default true
);

create table if not exists reactions (
  poem_id uuid not null references poems(id) on delete cascade,
  kind text not null default 'like',
  count integer not null default 0,
  primary key (poem_id, kind)
);

create table if not exists site_settings (
  id boolean primary key default true check (id),
  site_name text not null default 'Aksaraku',
  tagline text not null default 'Kumpulan Sajak dan Puisi Pilihan Berbahasa Indonesia',
  bio text not null default ''
);

insert into site_settings (id) values (true) on conflict do nothing;

create table if not exists readers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  google_id text unique,
  role text not null default 'reader' check (role in ('admin','reader')),
  created_at timestamptz not null default now()
);

-- Index pencarian sederhana
create index if not exists poems_published_idx on poems (published, created_at desc);
create index if not exists comments_poem_idx on comments (poem_id, created_at);
