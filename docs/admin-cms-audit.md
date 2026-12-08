# Audit sinkronisasi admin dan majalah

## Keputusan pengguna
- Sepuluh rubrik dalam satu CMS. Tujuh aturan paket lama hanya relevan untuk penerimaan bahan, bukan batas unggahan editorial admin.
- Google Form tetap penerimaan privat; tidak ada dashboard upload peserta. Semua publikasi dilakukan admin.
- Tiga rubrik baru harus berisi artikel. Seed menggunakan laporan/pengumuman arsip 2025 bersumber, bukan mengarang kegiatan aktif. Info Lomba dengan jelas berstatus DITUTUP.

## Matriks frontend/backend
| Permukaan | Sumber/backend | Pengelolaan admin |
|---|---|---|
| Cerita Utama, Cerita Pilihan, Pilihan Redaksi, Jelajah Bacaan, Cerita Budaya, Banner Bawah | `magazine_articles`, `sections`, `sort_order` | Artikel & posisi beranda: checkbox posisi, urutan angka |
| Daftar/filter 10 rubrik | `MAGAZINE_RUBRICS`, predicate `rubric` sebelum paging pada arsip | Rubrik CMS yang sama; database memeriksa nilai |
| Artikel `/artikel/[id]` | Public view hanya `status=published` | Buat, baca/list, edit, tarik draf, hapus |
| Sampul dan halaman/galeri | Bucket khusus `bestari-editorial-media` | Upload admin JPG/PNG/WebP, konversi WebP, urut ulang/lepas |
| Komik | `pages` array tersimpan sesuai urutan | Flipbook tombol/keyboard, pemilih halaman, mode gulir; tidak boleh publish tanpa halaman |
| Bahan Google Form | Inbox privat + token hash/idempotency lama | Review tetap privat, tautan Siapkan artikel membawa ID sumber; isi publik disalin/disunting manual agar kontak tidak bocor |
| Publikasi bahan Form | `source_inbox_id` + server publication guard | Jika ditautkan, bahan harus approved dan wali verified; review bukan publikasi otomatis |
| Upload peserta lama | RPC revoke, restrictive RLS, endpoint foto HTTP 410 | Dashboard/unggah/revisi redirect ke penerimaan bahan; profil tidak lagi menampilkan upload peserta |
| Iklan | Bucket banner + `placements` | CRUD banner tetap terpisah dari artikel; 9 posisi yang masih benar-benar dirender |
| Kerja sama | Public intake + admin list/status | Baru / Dihubungi / Ditutup; email, penawaran, pembayaran manual |
| Proposal | PDF + HTML di `public/` | Unduhan pada Kerja Sama, tanpa harga/angka jangkauan rekaan |
| Arsip lama `/karya` | Existing published_works + private media controls | Moderasi lama dipertahankan, tidak dimigrasi/destruktif; komik lama juga memakai flipbook |
| URL cerita statis lama | Redirect `/redaksi` | Tidak lagi menyajikan artikel statis yang lolos dari keputusan tarik/hapus CMS |
| Akun / peserta lama | Direktori dan review arsip | Bukan CRUD role/hapus akun sembarangan; pendaftaran peserta mandiri ditutup |

## Batas yang tetap eksplisit
- Gambar yang diupload admin ke bucket editorial bersifat publik bahkan saat artikel draf. Jangan unggah persetujuan wali/berkas pribadi; berkas lepas tidak dihapus otomatis.
- Enam bacaan bawaan telah dimasukkan ke CMS. Seed idempotent tidak menimpa perubahan admin; teks seed lokal dapat lebih panjang daripada ringkasan live yang pertama ditambahkan.
- `manage_magazine list` memuat daftar admin sekaligus; pencarian sisi klien. Arsip publik dipaginasi. Beranda dibatasi 200 artikel prioritas. Ini belum CMS skala besar dengan pencarian server penuh.
- Tidak ada editor rich text, preview privat bertoken, rollback versi, crop gambar, impor otomatis file Google Drive, pengiriman email otomatis, atau statistik iklan CTR. Jangan mengklaim tersedia.
- Catatan dan persetujuan wali diverifikasi manusia, bukan bukti kepatuhan hukum otomatis. Identitas pengelola, retensi dan kewenangan kontrak belum ditetapkan.
- Interaksi/poin karya lama dipertahankan. Artikel editorial baru belum memiliki sistem poin/komentar/like tersendiri.
- Proposal PDF diperbarui melalui sumber HTML dan `scripts/build-proposal.mjs`, bukan CMS dokumen.

## Validasi
- `npm run lint`: PASS tanpa warning setelah koreksi navigasi profil.
- Build produksi Next + TypeScript: PASS.
- Live DB transaction/rollback: PASS create draft, tidak bocor ke public view, publish+penempatan, delete, guard komik, guard non-admin.
- Live privileges: authenticated tidak dapat submit_work_package/reserve_work_photo; anon tidak dapat baca raw editorial.
- `tests/browser-magazine-cms.mjs` fixture PASS: 10 opsi rubrik, 6 posisi beranda, save payload, korelasi link publik, viewport 390/768/1440 tanpa overflow, flipbook next+mode gulir, redirect upload, HTTP PDF + signature.
- Browser awal memakai GPU SwiftShader crash pada pengulangan; tes akhirnya PASS dengan GPU dinonaktifkan, tanpa melonggarkan web security. Screenshot fixture bukan bukti privileged CRUD live.
- Belum diuji: upload gambar nyata melalui sesi admin produksi, end-to-end Google Form bergambar sampai publikasi, semua menu admin dengan akun nyata, perangkat PWA fisik.

## Revision: dedicated rubrics and specialized panels (2 December 2026)
- Ten canonical `/rubrik/[slug]` pages replace the archive selector; public DB query filters rubric and paginates 12 articles. Search, retry, empty state and responsive 3/2/1 grids implemented.
- Navigation details close on link click, route change, Escape and outside pointer.
- Classic WordPress-inspired content list/editor (not WordPress software or a literal pixel-perfect clone): status counts, title/author search, rubric filter, selection/bulk operations, 20-row pagination, title/body, excerpt, featured image, publication box and placement metadata. Editor remains plain text, not Gutenberg, and deletion is permanent after confirmation (no Trash/revisions/autosave).
- Separate `/admin/komik` and `/admin/lomba` editing panels. Comics expose ordered pages; contests expose organizer, deadline (end of day WIB), source HTTPS URL, eligibility, fees and registration status. SQL RPC validates published contests and requires comic pages. Existing publication and source-review protections retained.
- Proposal HTML/PDF includes real Bestari Kids logo and event arrangements initiated by Bestari Kids or requested by prospective partners; negotiated scope/budget only.
- Original fictional three-page comic `Penjaga Taman Kecil`, AI-assisted illustrations reviewed visually; optimized WebP files total about 1.2 MB. Content seed is idempotent; execute only after images deploy. Existing 2025 competition archive gets explicit metadata; no fabricated open deadlines.

### Tests before revision commit/push
- `npm run lint`: PASS.
- Environment-configured `npm run build`: PASS (34 static pages, including ten rubric routes).
- `git diff --check`: PASS.
- Updated `tests/browser-magazine-cms.mjs`: PASS against local production build. Fixture browser coverage: eight general rubric controls + two specialized panels, draft save and six placements, home/flipbook, PDF, retired upload redirect, all ten canonical routes, 12/12/1 pagination for 25 records, search empty, failed fetch/retry, invalid slug 404, dropdown click/Escape/outside closure, category/home overflow checks at 390/768/1440px. Screenshots reviewed for editor/category layout.
- Live Supabase transaction with rollback: PASS for draft hidden from public view, contest JSON persistence and publish, invalid contest rejection, empty comic rejection, permanent delete and non-admin RPC rejection. No QA content retained.
- Bounds: fixture browser tests do not prove real production admin image upload/authentication, bulk operations under partial network failure, or end-to-end private Google Form image handling. No claim of zero bugs or 100% WordPress equivalence. Full points/ads/auth regression suite not rerun for this revision.
