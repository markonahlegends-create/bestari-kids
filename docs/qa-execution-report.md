# Bestari Kids — hasil eksekusi QA

Tanggal laporan: 2 Desember 2026. Khusus pilot tester dewasa/data fiktif.

## Ringkasan

- **11/11 skenario browser lokal lulus** setelah perbaikan.
- **Uji database Supabase live lulus**, menggunakan fixture transaksi yang di-rollback.
- ESLint, production build/TypeScript, dan `git diff --check` lulus.
- `npm audit --omit=dev`: **0 vulnerabilities** pada waktu pemeriksaan, bukan jaminan keamanan menyeluruh.
- Halaman production `/auth/forgot` berhasil diambil melalui alat fetch.

## Bug yang ditemukan dan diperbaiki

1. **False success saat tarik kiriman.** Respons DELETE tanpa baris yang berubah
   (misalnya admin sudah memoderasi pada saat yang sama) sebelumnya dianggap
   sukses dan kartu dihapus dari state lokal. Penghapusan kini dibatasi ke
   pending/private dan wajib mengembalikan satu ID. Jika tidak, kartu tetap ada
   dan error ditampilkan. Skenario browser direproduksi gagal sebelum patch,
   lalu lulus setelah patch.
2. **Penghitung teks tidak konsisten dengan teks tersimpan.** Form menghitung
   whitespace tepi, sedangkan proses simpan merapikannya. Penghitung kini memakai
   normalisasi yang sama dan UI menjelaskan perapian spasi/baris kosong tepi.
   Spasi di dalam teks serta baris baru tetap dihitung. `A B` = 3 karakter.
   Tidak ada batas panjang baru yang diterapkan.

## 11 skenario browser lokal

Browser Chromium menjalankan build production lokal. Endpoint Supabase dicegat
oleh fixture fiktif; ini **bukan E2E live** dan bukan pembuktian RLS dari browser.

1. Prefill revisi, catatan, penghitung spasi, kirim ulang kembali pending.
2. Notifikasi belum dibaca → tandai dibaca.
3. Filter admin dan persetujuan privat → publikasi eksplisit → penarikan.
4. User member tidak melihat antrean admin.
5. Detail karya dan riwayat tampil.
6. Muat ulang galeri menampilkan publikasi baru.
7. Tautan recovery kedaluwarsa menampilkan error, tanpa formulir sandi.
8. Penarikan yang tidak menghapus baris mempertahankan kartu dan memberi error.
9. Jumlah karakter cocok dengan normalisasi saat menyimpan.
10. Permintaan recovery menampilkan konfirmasi netral.
11. Validasi konfirmasi sandi dan update berhasil dengan sesi fiktif.

## Uji live Supabase

Transaksi memakai dua profil fiktif dan admin yang sudah ada, tanpa mengubah
kiriman yang sudah ada. Semua fixture di-rollback. Pengujian memakai role/JWT
subject simulation di database, bukan login email sungguhan.

Lulus: isolasi kiriman/notifikasi antar-user; member dilarang memoderasi dan
menaikkan role sendiri; revisi mengembalikan pending/private dan menghapus
metadata review aktif; pending tidak dapat direvisi ulang; inbox admin untuk
kiriman/revisi; persetujuan tetap privat; publikasi terbaca di curated view oleh
anon; tabel mentah tidak terbaca anon; admin tidak dapat menandai inbox milik
member dibaca; penarikan menghilangkan karya dari view; riwayat lifecycle tercatat.

## Batas pengujian

- Browser langsung ke production gagal `net::ERR_CONNECTION_CLOSED` akibat akses
  jaringan lingkungan pengujian. Tidak ada upaya mematikan/bypass proteksi SSO.
- SMTP dan email recovery sungguhan **tidak diuji ulang oleh agen**. Pemilik telah
  melaporkan SMTP berhasil diuji. Tidak membaca Gmail, mengambil recovery link,
  mereset password akun pemilik, atau meminta rahasia.
- Pengujian ini bukan audit keamanan lengkap, uji beban, atau izin membuka siswa.

## Menjalankan ulang browser lokal

`npm ci`, lalu build dengan URL/publishable key publik project pilot. Jalankan
`npm run start -- --port 3010`, kemudian `npm run test:browser`. Browser script
hanya untuk local QA; jangan arahkan ke production karena API dimock.

Pada lingkungan tanpa pustaka NSS, diperlukan library Chromium sistem.
Lingkungan QA ini menggunakan library al2023 dari paket Chromium di `.cache/`
(ignored) melalui `LD_LIBRARY_PATH`; di mesin biasa dapat memakai
`CHROMIUM_PATH` yang menunjuk executable Chromium terpasang. Jangan simpan
cache browser atau kredensial di Git.

## Rekomendasi berikutnya

1. Smoke test patch terbaru di production: tarik kiriman pending; filter antrean;
   revisi dan notifikasi memakai dua sesi tester dewasa.
2. Konfirmasi alur recovery sungguhan lengkap (bukan hanya email diterima): link,
   password baru, login ulang, serta link kedaluwarsa/telah dipakai. Jangan bagikan
   link atau sandi.
3. Jalankan pilot kecil 2–3 tester dan catat kendala. Tambahkan pembatasan spam,
   pemantauan kegagalan, serta tinjauan backup/restore sebelum memperluas akses.
4. Tunda siswa/media/komentar/poin sampai persyaratan privasi, moderasi dan
   operasional siap. Gmail SMTP cukup untuk pilot terbatas; pantau kuota.
