-- Jalankan di SQL Editor Supabase (sekali saja).
-- Bucket penyimpanan untuk gambar sajak.

insert into storage.buckets (id, name, public)
values ('aksaraku-media', 'aksaraku-media', true)
on conflict (id) do nothing;

-- Publik boleh membaca gambar
create policy "public read media" on storage.objects
  for select using (bucket_id = 'aksaraku-media');
