# Sajak

Platform publikasi sajak ala Medium dengan landing page animatif (GSAP),
akun pembaca, dan dashboard admin. Dibangun dengan Next.js App Router.
Tanpa database eksternal: data disimpan di file JSON lokal (folder data/).

## Struktur halaman
- /            Landing page (animasi GSAP: hero, statistik, sajak terbaru)
- /puisi       Daftar sajak + pencarian + filter label
- /puisi/[id]  Baca sajak (dikunci, harus masuk)
- /daftar      Registrasi akun pembaca
- /masuk       Login (pembaca dan admin satu pintu)
- /arsip       Arsip per tahun
- /tentang     Bio penulis
- /admin       Dashboard statistik (khusus admin)
- /admin/kelola        Tulis/edit/hapus/draft sajak
- /admin/komentar      Moderasi komentar
- /admin/pengaturan    Identitas situs + ganti kredensial admin

## Fitur
- Gerbang baca: isi sajak hanya tampil untuk pengunjung yang sudah masuk
- Akun pembaca (nama, username, password ter-hash scrypt)
- Komentar memakai identitas akun, bisa dimoderasi admin
- Like, hitungan dibaca, estimasi waktu baca
- Dashboard statistik + sajak terpopuler
- Pengaturan situs: nama, tagline, bio (langsung mengubah header/footer)

## Menjalankan
1. npm install
2. Salin .env.example ke .env, isi ADMIN_USERNAME, ADMIN_PASSWORD, AUTH_SECRET
   (generate secret: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
3. npm run dev  -> http://localhost:3000
4. Produksi: npm run build && npm run start

Admin default bila .env kosong: admin / admin123. Ganti sebelum publik.

## Catatan deploy
Penyimpanan file JSON cocok untuk VPS/server sendiri. Untuk serverless
(Vercel dkk), ganti lib/store.ts ke database (SQLite/Postgres/Upstash).
Catatan: mode dev Next menyematkan data debug di payload saat ada error
render; mode produksi bersih - selalu uji gerbang baca dengan npm run start.
