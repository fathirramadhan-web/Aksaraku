-- Newsletter: tabel langganan. Jalankan di SQL Editor Supabase.
create table if not exists newsletter_subscribers (
  email text primary key,
  token text not null unique,
  created_at timestamptz not null default now()
);
alter table newsletter_subscribers enable row level security;
