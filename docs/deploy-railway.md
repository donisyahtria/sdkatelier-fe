# Deploy SDK Atelier: Vercel + Railway + Neon

Frontend tetap di `https://sdkatelier-fe.vercel.app`. Backend di Railway dan PostgreSQL di Neon. Panduan ini memakai satu instance backend dan volume upload persisten.

## 1. Buat database Neon

1. Login di https://console.neon.tech dan buat project Free bernama `sdkatelier`.
2. Pilih region dekat dengan region Railway jika tersedia. Biarkan versi PostgreSQL dan nama database default; database `neondb` juga boleh digunakan.
3. Klik **Connect**. Pilih branch, database dan role milik project ini.
4. Salin connection string PostgreSQL dengan **Connection pooling aktif** untuk `DATABASE_URL`.
5. Matikan Connection pooling, lalu salin connection string langsung untuk `DIRECT_URL` (migrasi Prisma).
6. Simpan kedua URL di pengaturan Railway pada langkah 3. Jangan kirim URL lengkap di chat, taruh di frontend, atau commit ke Git. Pertahankan parameter SSL bawaan Neon.

Database Neon baru terpisah dari PostgreSQL lokal. Seed membuat draft contoh SDK Atelier, tanpa menerbitkan otomatis. Isi/edit/upload lama di komputer tidak ikut pindah; pemindahan konten dan file lama perlu dilakukan tersendiri.

## 2. Masukkan backend ke repository

Saat panduan dibuat, repository Git ada di `fe`; folder `be` di sebelahnya belum berada dalam repository. Deploy repository frontend saja tidak menyertakan backend.

Buat repository GitHub kosong, misalnya `sdkatelier-be`, lalu jalankan dari folder `be`:

```powershell
git init -b main
git add .
git status --short
```

Pastikan `.env`, `uploads` dan `node_modules` tidak ada pada daftar file yang akan di-commit. `.gitignore` backend sudah mengecualikannya. Kemudian:

```powershell
git commit -m "Prepare SDK Atelier backend for Railway"
git remote add origin https://github.com/USERNAME/sdkatelier-be.git
git push -u origin main
```

Ganti USERNAME. Jika Anda kemudian menyatukan `fe` dan `be` dalam satu repository, Root Directory Railway harus `/be` dan Config File Path `/be/railway.json`. Untuk repository khusus backend, root adalah `/` dan config `/railway.json`.

## 3. Siapkan layanan Railway

1. Buat **Empty Project** lalu **Empty Service**, supaya volume dan variables bisa diatur sebelum deploy pertama.
2. Hubungkan service ke repository `sdkatelier-be` pada bagian Source.
3. Tambahkan **Volume**, hubungkan ke service backend, dan gunakan mount path **`/data`**. Volume Free saat ini 0,5 GB; sesuaikan pemakaian foto/video.
4. Masukkan variables berikut sebelum deploy. Gunakan Raw Editor jika tersedia; isi password sendiri di dashboard.

```dotenv
NODE_ENV=production
HOST=0.0.0.0
PORT=8080
FRONTEND_ORIGIN=https://sdkatelier-fe.vercel.app
PUBLIC_API_URL=https://sdkatelier-fe.vercel.app
UPLOAD_DIR=/data/uploads
TRUST_PROXY_HOPS=1
DATABASE_URL=CONNECTION_STRING_NEON_POOLED
DIRECT_URL=CONNECTION_STRING_NEON_DIRECT
BOOTSTRAP_ADMIN=true
ADMIN_EMAIL=EMAIL_ADMIN_ANDA
ADMIN_PASSWORD=PASSWORD_ADMIN_MINIMAL_12_KARAKTER
```

`PUBLIC_API_URL` sengaja menunjuk origin frontend: setelah proxy Vercel disiapkan, URL foto/video dan cookie admin memakai domain yang sama. Origin Railway hanya menjadi tujuan proxy.

5. Deploy. `Dockerfile` memasang dependensi dan membuat Prisma Client. `railway.json` memilih Docker, start command dan healthcheck. Startup menjalankan migrasi `deploy` (tanpa reset), seed tanpa menimpa data, lalu membuat admin hanya jika `BOOTSTRAP_ADMIN=true` dan admin belum ada. `npm start` lokal tetap berjalan seperti biasa.
6. Setelah healthcheck lulus, buka **Settings → Networking → Generate Domain**. Gunakan target port 8080, lalu simpan alamat `https://NAMA-API.up.railway.app`.
7. Buka `https://NAMA-API.up.railway.app/api/health`; hasilnya harus `{"status":"ok","database":"connected"}`.
8. Setelah admin berhasil dibuat, hapus `BOOTSTRAP_ADMIN` dan `ADMIN_PASSWORD` dari variables Railway, lalu redeploy. Mengubah variable password tidak mengganti akun admin yang sudah ada.

Untuk akun Free/Trial: layanan dapat berhenti ketika kredit habis; Free juga tidur saat tidak aktif. Limited Trial dapat membatasi koneksi keluar ke Neon sampai akun diverifikasi. Kuota volume/kredit terlihat di dashboard. Panduan ini tidak mengaktifkan langganan atau pembelian.

Jika muncul `P1001` ke `localhost:5432`, periksa **Variables pada service backend Railway**, bukan `.env` komputer atau Environment Variables Vercel. Isi `DATABASE_URL` dengan URL Neon pooled dan `DIRECT_URL` dengan URL Neon direct, lalu terapkan perubahan dan redeploy. `DIRECT_URL` diprioritaskan oleh Prisma untuk migrasi; mengganti DATABASE_URL saja tidak cukup jika DIRECT_URL masih menunjuk localhost. Konfigurasi deployment terbaru menghentikan startup lebih awal dengan pesan yang menyebut variable yang perlu diperbaiki.

## 4. Hubungkan frontend Vercel

Jalankan di folder `fe` memakai domain API asli dari langkah sebelumnya:

```powershell
node scripts/configure-vercel-backend.mjs https://NAMA-API.up.railway.app
```

Skrip membuat/memperbarui `vercel.json` dengan proxy `/api/*` dan `/media/*`, menonaktifkan cache route tersebut, serta fallback SPA untuk `/admin`, `/preview` dan `/projects`. Rewrites selalu mempertahankan path `/api` dan `/media` pada tujuan Railway. Konfigurasi tidak dibuat sebelum domain API tersedia.

Di Vercel **Settings → Environment Variables**, kosongkan/hapus override `VITE_API_URL` dan `VITE_CMS_CONTENT_URL` untuk Production. Production menggunakan origin frontend sendiri. Jangan isi connection string database atau password pada `VITE_*`.

Commit/push frontend terbaru beserta `vercel.json`, lalu redeploy di Vercel. Deployment frontend yang lama tidak memiliki CMS/backend terbaru. Pastikan Vercel mengambil commit yang benar.

## 5. Verifikasi alur

1. Buka `https://sdkatelier-fe.vercel.app/api/health`; respons JSON harus sama dengan healthcheck Railway.
2. Buka `/admin`, login dengan akun yang baru dibuat, upload foto, simpan dan refresh.
3. Gunakan Preview lalu Terbitkan. Sebelum publikasi pertama, homepage menampilkan halaman persiapan dan `/api/content` memberi 404; ini normal.
4. Buka homepage dalam jendela incognito untuk memastikan konten terbit dan media bisa dilihat pengunjung.
5. Redeploy backend lalu pastikan upload sebelumnya masih tampil. Backup database Neon dan isi volume secara terpisah.

Cookie tetap HttpOnly + Secure + SameSite=Strict; proxy membuat browser meminta API dan media melalui origin frontend. Jangan mengganti cookie menjadi tidak aman untuk mengatasi login gagal. Tetapkan FRONTEND_ORIGIN tepat ke domain Production yang dipakai, bukan URL preview deploy acak.

## Referensi

- Railway Express: https://railway.com/guides/express
- Railway volume: https://docs.railway.com/volumes
- Railway Free: https://docs.railway.com/pricing/free-plan
- Neon Connect: https://neon.com/docs/connect/connect-from-any-app
- Vercel external rewrites: https://vercel.com/docs/routing/rewrites
