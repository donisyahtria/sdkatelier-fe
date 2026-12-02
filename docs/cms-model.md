# Model konten dan alur editorial

Contoh lengkap: `docs/cms-content.example.json`. Sumber konten awal: `src/data/content.js`.

## Proyek

| Field         | Tipe        | Aturan                                                                                                                                           |
| ------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`          | string unik | Stabil selama proyek diedit; proyek baru memakai UUID.                                                                                           |
| `name`        | string      | Nama proyek, wajib sebelum published.                                                                                                            |
| `category`    | enum        | `Residential` atau `Commercial`.                                                                                                                 |
| `location`    | string      | Lokasi, wajib sebelum published.                                                                                                                 |
| `year`        | string      | Tahun proyek, wajib sebelum published.                                                                                                           |
| `description` | string      | Cerita proyek, wajib sebelum published.                                                                                                          |
| `images`      | string[]    | Galeri berurutan, minimal 1 foto sebelum published. Foto 1 adalah cover archive; foto 1–2 adalah preview homepage. Semua foto tersedia di popup. |
| `status`      | enum        | `draft` atau `published`. Proyek baru selalu draft.                                                                                              |
| `featured`    | boolean     | Menandai calon proyek unggulan homepage. Draft tidak ditampilkan walaupun featured.                                                              |
| `order`       | integer ≥ 0 | Angka kecil lebih dulu. Nama menjadi pembeda jika urutan sama.                                                                                   |

`portfolio.featuredLimit` adalah 4 atau 6. Pemilihan homepage: filter published → filter featured → urutkan order/nama → ambil sesuai batas. Archive: semua published → filter kategori → pagination 9 item. Tidak ada batas total proyek. Array proyek kosong tetap menghasilkan halaman kosong yang dapat digunakan.

## Konten homepage

| Grup        | Field yang diedit                                             |
| ----------- | ------------------------------------------------------------- |
| `studio`    | name, email, location, instagramUrl opsional                  |
| `hero`      | title (2 baris), eyebrow, caption, media.type/src/poster/alt  |
| `about`     | heading (3 baris), text, more, images (2 foto dengan src/alt) |
| `services`  | title, stage, description untuk tiap layanan                  |
| `journal`   | title, caption, images (2 foto dengan src/alt)                |
| `portfolio` | featuredLimit                                                 |

GIF/video hero memerlukan poster pada alur publish dashboard agar tersedia gambar diam. Konten teks disimpan sebagai teks biasa, bukan HTML. URL publik memakai http(s) atau path pada origin website.

## Draft dan published

Workspace backend menyimpan dua snapshot independen. Seluruh alur ini sudah terhubung pada tahap 4:

```text
working copy di editor
       │ Simpan draft / Preview
       ▼
draft snapshot ── validasi + Terbitkan ──► published snapshot
       │                                       │
       ▼                                       ▼
   /preview                             / dan /projects
```

Mengubah status sebuah proyek adalah perubahan draft. Hanya **Terbitkan** yang mengganti snapshot publik. Publikasi berlaku untuk seluruh draft workspace, termasuk homepage, layanan, urutan, penghapusan, dan status proyek. Proyek yang tetap berstatus draft tidak muncul di halaman publik. Preview archive dapat menampilkan proyek draft untuk pemeriksaan.

## Penyimpanan admin saat ini

- `GET /api/admin/content` memuat draft beserta `revision`.
- `PUT /api/admin/content` menerima `{ content, revision }` dan mengembalikan `{ draft, savedAt, revision }`. HTTP 409 menjaga draft terbaru agar tidak tertimpa tab lama. Editor mempertahankan isian dan menawarkan unduh JSON atau muat ulang versi server.
- Upload multipart `file` ke `/api/admin/media` menghasilkan URL permanen. File disimpan di backend dan metadata di PostgreSQL. Media draft hanya dapat diakses admin sampai diterbitkan.
- Urutan URL dalam `project.images` adalah urutan galeri. Jika batch upload berhenti, hasil yang sudah berhasil tetap ditambahkan ke editor.
- Login ulang setelah sesi kedaluwarsa mempertahankan isian selama komponen editor belum ditutup. Simpan draft tetap eksplisit.
- Preview menyimpan perubahan sebelum membuka `/preview` dengan autentikasi admin. Mode desktop/mobile memakai iframe; preview proyek langsung membuka galeri. Preview homepage mengikuti seleksi proyek publik, sedangkan archive preview juga menampilkan proyek draft.
- Terbitkan hanya aktif untuk draft tersimpan dengan perubahan publik. Konfirmasi mencakup seluruh snapshot; validasi backend tetap menentukan keberhasilan. `POST /api/admin/content/publish` memakai revision terakhir dan mengembalikan revision baru serta publishedAt. Perubahan proyek privat saja tidak memerlukan publikasi ulang.
- Perbandingan snapshot mengabaikan urutan key JSONB, tetapi mempertahankan urutan array/foto.
- Halaman publik membaca `/api/content` tanpa cookie admin. Belum terbit (404) menampilkan halaman persiapan; kegagalan lain menampilkan coba lagi tanpa fallback ke demo atau draft.

## Penyimpanan prototype lama

IndexedDB: `djiwaruang-cms-demo`, versi 1.

- Store `documents`, key `workspace`: `{ draft, published, savedAt, publishedAt }`.
- Store `assets`, key `id`: `{ id, blob, name, type }`.
- Upload disimpan sebagai Blob, kemudian direferensikan dengan `asset:<uuid>` dalam snapshot.
- Object URL dibuat ulang ketika halaman dibuka, dan dilepas saat aplikasi ditutup/unmount. Snapshot tidak menyimpan object URL sementara.
- Upload divalidasi format/ukuran sebelum transaksi. Penyimpanan snapshot dan batch upload masing-masing menggunakan transaksi atomik. Error penyimpanan ditampilkan kepada editor.
- Adapter ini dipertahankan hanya untuk memindahkan draft lokal lama. Halaman publik dan preview sudah sepenuhnya membaca backend.

Pilihan Salin draft lokal membaca snapshot lama tanpa mengubahnya, mengunggah setiap media yang dirujuk satu kali, lalu mengganti referensi `asset:` dengan URL server. Isi masuk editor untuk diperiksa dan baru masuk database setelah Simpan draft. Tidak ada penghapusan otomatis aset lokal maupun server.

## Batas operasional

Publikasi tidak memiliki penjadwalan atau riwayat rollback. Konten yang sudah terbit tetap sama sampai publikasi berikutnya. Pengunjung melihat versi terbaru saat membuka/memuat ulang halaman. Backup database dan uploads tetap diperlukan; deploy/backup otomatis berada di luar integrasi tahap 4.

Endpoint publik default mengikuti `VITE_API_URL` dengan path `/api/content`. `VITE_CMS_CONTENT_URL` opsional mengganti URL baca saja. Login, draft, upload, preview, dan publikasi menggunakan endpoint di `../be`.
