# SDK Atelier

Identitas tampilan dan konten awal memakai SDK Atelier. Email contoh adalah `hello@sdkatelier.id`; pastikan mailbox tersedia sebelum dipakai untuk kontak. Nama penyimpanan browser lama dipertahankan untuk pemindahan draft. Skrip `node scripts/rebrand-studio.js` di backend memperbarui teks merek dalam draft dan snapshot terbit yang sudah ada; `--check` hanya memeriksa kebutuhan pembaruan. Skrip mempertahankan proyek, lokasi media, akun admin dan status publikasi.

Landing page React + Vite, dengan desain editorial yang mengikuti referensi: warna putih hangat, tipografi besar, fotografi interior, dan susunan proyek asimetris. Responsif untuk desktop dan mobile.

## Menjalankan

```bash
npm install
npm run dev
```

Pada PowerShell yang memblokir `npm.ps1`, gunakan `npm.cmd install` dan `npm.cmd run dev`.

```bash
npm run build
npm run preview
```

## Konten dan komponen

- `src/data/content.js`: seluruh contoh konten utama, alamat email, proyek, layanan, serta konfigurasi hero.
- `src/App.jsx`: komponen Header, Hero, About, Projects, Services, Journal, dan Footer.
- `src/components/ProjectDialog.jsx`: popup galeri proyek, navigasi thumbnail/keyboard, dan swipe.
- `src/project-gallery.css`: layout galeri desktop dan popup layar penuh di mobile.
- `src/lib/content.js`: pembacaan dan validasi snapshot publik dari API CMS, tanpa fallback data lokal.
- `src/lib/portfolio.js`: pemilihan proyek published/unggulan, urutan, pagination, dan validasi publikasi.
- `src/components/ProjectArchive.jsx`: halaman semua proyek dengan filter dan pagination.
- `src/admin/`: dashboard, editor proyek/homepage, upload, dan preview.
- `src/hooks/useServerWorkspace.js`: baca/simpan draft, upload, publikasi, dan pemindahan konten lama.
- `src/hooks/useSiteContent.js`: baca snapshot publik atau draft preview dari server.
- `src/lib/local-cms.js` dan `src/hooks/useWorkspace.js`: adapter prototype lama; hanya pembacaan draft lokal untuk pemindahan yang masih digunakan aplikasi.
- `src/styles.css`: layout responsif.
- `src/components/Motion.jsx`: komponen mask teks dan lapisan gambar.
- `src/hooks/usePageMotion.js`: scroll halus, pemicu reveal, dan parallax.
- `src/motion.css`: durasi, easing, marquee, dan dukungan `prefers-reduced-motion`.
- `public/images/`: foto contoh yang disimpan lokal.

Nama proyek, lokasi, deskripsi, dan alamat `hello@sdkatelier.id` adalah placeholder untuk ditinjau/diganti sebelum publikasi. Tombol kontak membuka aplikasi email; belum ada pengiriman formulir melalui backend. Tautan Instagram hanya ditampilkan jika `studio.instagramUrl` diisi dengan URL valid. Foto contoh berasal dari Unsplash, bukan dokumentasi proyek studio.

## Animasi nama dan hero

Nama studio mula-mula tidak terlihat secara visual, tetapi tetap memiliki nama aksesibel. Kata-katanya muncul dari bawah melalui mask setelah 200–300 ms, mengikuti pola situs referensi. Metadata menyusul setelah 400–600 ms, lalu hero masuk dengan fade dan pergeseran halus. Pengunjung dengan preferensi mengurangi gerakan langsung melihat tulisan tanpa animasi.

Transisi section memakai reveal per baris saat memasuki viewport, zoom-out pada foto About/Journal, parallax ringan pada foto, serta marquee horizontal di Journal. Smooth scroll menggunakan Lenis; touch tetap mengikuti scroll bawaan perangkat. Reveal hanya berjalan sekali untuk tiap elemen, sedangkan parallax mengikuti scroll dua arah. Detail konfigurasi dan catatan pencocokan ada di [docs/motion.md](docs/motion.md).

Hero default menggunakan foto dengan gerakan zoom/pan halus. Tombol pause/play mengontrol gerakan. Untuk mengganti menjadi video, taruh file di `public/media/` dan ubah `hero.media`:

```js
{
  type: 'video',
  src: '/media/studio.mp4',
  poster: '/images/hero.jpg',
  alt: 'Video interior SDK Atelier'
}
```

Video memakai `muted`, `loop`, dan `playsInline`. Autoplay mengikuti kebijakan browser dan preferensi mengurangi gerakan. Jika autoplay diblokir, tersedia tombol play. Jika video gagal dimuat, halaman menampilkan poster.

Untuk GIF gunakan `type: 'gif'` dan `src: '/media/studio.gif'`. Sertakan `poster` berupa gambar diam: pause GIF dilakukan dengan menggantinya ke poster. Video MP4 lebih sesuai untuk media panjang. Tanpa poster, GIF yang dijeda menampilkan bidang diam.

## Galeri proyek dalam popup

`project.images` berisi semua foto galeri dalam urutan tampil. Homepage hanya mengambil dua foto pertama; menambahkan foto detail tidak menambah kolom di homepage. Rumah Sela memiliki enam foto contoh untuk mencoba galeri.

Popup menampilkan satu foto besar tanpa memotong proporsi gambar, thumbnail horizontal, dan penanda posisi foto. Navigasi tersedia melalui tombol sebelumnya/berikutnya, tombol keyboard kiri/kanan, thumbnail, dan swipe horizontal pada layar sentuh. Setelah foto terakhir, navigasi kembali ke foto pertama. Proyek dengan satu foto tidak menampilkan tombol navigasi atau thumbnail.

Nama proyek dan tombol tutup tetap di atas saat popup digulir. Mobile memakai layar penuh; scroll vertikal dan pinch-zoom tetap tersedia. Tombol Escape menutup popup dan fokus kembali ke pemicunya. Membuka ulang proyek memulai dari foto pertama. Galeri juga menyediakan status saat gambar dimuat atau gagal dimuat.

## Portofolio dan dashboard admin

| Halaman       | URL lokal                        |
| ------------- | -------------------------------- |
| Homepage      | `http://localhost:5173/`         |
| Semua proyek  | `http://localhost:5173/projects` |
| Admin         | `http://localhost:5173/admin`    |
| Preview draft | `http://localhost:5173/preview`  |

Homepage menampilkan maksimal 4 atau 6 proyek **published + featured**, berdasarkan `order` terkecil. Tombol Semua Proyek membuka halaman khusus, dengan filter kategori dan pagination 9 proyek per halaman. Filter dan nomor halaman tersimpan dalam URL, misalnya `/projects?category=Residential&page=2`. Galeri popup tersedia dari homepage maupun halaman portofolio.

Di `/admin`, masuk dengan email dan password akun admin backend. Jalankan backend dari `../be` dengan `npm.cmd run dev`. Login memakai cookie sesi HttpOnly dari server; refresh memeriksa sesi, logout mencabut sesi, dan tab aktif memeriksa ulang setiap 60 detik. Dashboard membaca draft dari PostgreSQL dan dapat menambah/mengedit/menghapus proyek, memilih unggulan, mengubah status dan urutan, mengunggah beberapa foto, mengurutkan foto, serta mengedit homepage/layanan/kontak. Jika server tidak tersedia, dashboard menampilkan opsi coba lagi tanpa menggantinya dengan data demo.

Alur kerja:

1. Edit konten. Proyek baru otomatis berstatus draft.
2. Upload media ke server dan atur urutan foto.
3. Klik **Simpan draft** untuk menyimpan seluruh perubahan ke database.
4. Jika terjadi konflik antar-tab, unduh salinan isian sebelum memilih **Muat versi server**. Draft lama tidak menimpa versi terbaru secara otomatis.
5. Klik **Preview** untuk menyimpan perubahan dan melihat draft server dalam tampilan desktop/mobile. **Preview proyek** langsung membuka galerinya; daftar proyek preview juga menampilkan proyek draft.
6. Ubah status proyek yang siap menjadi **Published**, simpan draft, lalu klik **Terbitkan** dan konfirmasi. Validasi dijalankan sebelum snapshot publik diganti. Publikasi berlaku untuk seluruh website, termasuk penghapusan.
7. Buka atau muat ulang homepage/daftar proyek untuk melihat hasil publikasi. Mengubah status proyek saja tidak menerbitkannya.

Draft admin disimpan di **PostgreSQL**, file upload di `be/uploads` dengan metadata database. Foto dibatasi 8 MB/file, video MP4/WebM 40 MB/file. Jika sebagian upload gagal, foto yang sudah berhasil tetap masuk galeri. Upload belum menjadi isi draft sampai **Simpan draft** diklik. File tidak dibersihkan otomatis ketika dilepas dari draft; backup database dan folder upload bersama.

Jika ada draft IndexedDB dari versi sebelumnya, pilihan **Salin draft lokal** mengunggah media yang dirujuk dan menyalin isinya ke editor. Periksa lalu simpan secara eksplisit; data lokal asal tetap tersedia. Saat sesi habis, login ulang mempertahankan isian selama halaman belum ditutup/di-refresh. Perubahan yang belum disimpan tetap hilang jika halaman ditutup.

Field serta aturan publikasi dirinci di [docs/cms-model.md](docs/cms-model.md). Jalankan `npm test` untuk pengujian seleksi dan pagination proyek.

## Menyambungkan backend CMS

Panduan deployment Vercel + Railway + Neon tersedia di [docs/deploy-railway.md](docs/deploy-railway.md), termasuk volume upload, migrasi database dan proxy login dengan domain yang sama.

Backend Express/Prisma/PostgreSQL tersedia di `../be`. Tahap 1–4 selesai: satu admin, autentikasi, editor draft, upload, preview server, publikasi, dan halaman publik. Admin menggunakan `useServerWorkspace`; halaman publik dan `/preview` menggunakan `useSiteContent`. IndexedDB hanya dipertahankan untuk pemindahan draft lama.

1. Salin `.env.example` menjadi `.env.local`.
2. Atur `VITE_API_URL` ke origin backend untuk autentikasi, draft, upload, dan publikasi (development default `http://localhost:4000`; production default origin frontend, memerlukan reverse proxy `/api` dan `/media`). Baca publik secara default menggunakan `${VITE_API_URL}/api/content`; `VITE_CMS_CONTENT_URL` hanya perlu diisi untuk mengganti endpoint baca publik. Jangan masukkan kredensial dalam variabel `VITE_*`.
3. Endpoint GET mengembalikan objek JSON dengan struktur sama seperti `defaultContent` di `src/data/content.js`. Contoh JSON tersedia di `docs/cms-content.example.json`.
4. Aktifkan CORS untuk origin frontend jika backend terpisah. URL media dari CMS harus URL HTTPS lengkap atau path pada origin frontend.
5. Jalankan ulang Vite setelah mengganti environment variable; untuk produksi, build ulang.

Homepage dan `/projects` selalu meminta snapshot terbit tanpa cookie admin dan tanpa menggunakan data lokal. Sebelum publikasi pertama, respons 404 menampilkan halaman sedang disiapkan. Gangguan jaringan, timeout 10 detik, atau respons tidak valid menampilkan pesan dan tombol coba lagi; tidak ada fallback ke demo/draft. Jangan menghapus IndexedDB `djiwaruang-cms-demo` sebelum memindahkan draft lokal yang ingin dipertahankan. Kategori proyek: `Residential` dan `Commercial`. Field `year` berupa string.

Hosting produksi perlu mengarahkan path aplikasi (`/projects`, `/admin`, `/preview`) ke `index.html` supaya direct link dan refresh berfungsi. Vite dev/preview sudah mendukung fallback tersebut. `/admin` dan `/preview` memerlukan sesi backend yang valid; preview membaca endpoint admin yang tidak di-cache dan memakai meta noindex. Sesi diperiksa saat kembali ke tab dan setiap 60 detik pada tab aktif. Data konten lama di IndexedDB tidak otomatis dipindah ke server.

Backend menangani akun admin tunggal, sesi, izin upload/edit/publish dan validasi file. Konflik revision saat simpan maupun terbitkan tidak menimpa versi baru secara otomatis. Endpoint baca konten yang sudah dipublikasikan dapat diakses publik. Jangan menyimpan password, token admin, atau kunci rahasia dalam variabel `VITE_*` karena isinya masuk ke bundle browser. Tidak ada registrasi pengguna di landing page ini.

Verifikasi tahap 4 mencakup build produksi, tes portofolio/perbandingan snapshot dan media, tes HTTP backend, serta alur browser dengan PostgreSQL pada schema uji terpisah: preview privat, autosave sebelum preview, publikasi/batal/validasi/konflik, privasi media, pagination, gangguan jaringan, dan layar 320/390 px. Pengujian tidak menerbitkan draft proyek asli.

## Sumber foto contoh

Foto diunduh dari `images.unsplash.com` dengan ID berikut:

| File          | ID foto                          |
| ------------- | -------------------------------- |
| hero.jpg      | photo-1600210492486-724fe5c67fb0 |
| living.jpg    | photo-1600607687920-4e2a09cf159d |
| bedroom.jpg   | photo-1616486338812-3dadae4b4ace |
| detail.jpg    | photo-1494438639946-1ebd1d20bf85 |
| curtain.jpg   | photo-1616486029423-aaa4789e8c9a |
| cafe.jpg      | photo-1554118811-1e0d58224f24    |
| dining.jpg    | photo-1600210491892-03d54c0aaf87 |
| workspace.jpg | photo-1497366754035-f200968a6e72 |
