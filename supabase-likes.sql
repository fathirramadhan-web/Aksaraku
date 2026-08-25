-- Jalankan di SQL Editor Supabase (untuk fitur like sekali per user).

create table if not exists poem_likes (
  poem_id uuid not null references poems(id) on delete cascade,
  reader_id uuid not null references readers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poem_id, reader_id)
);
