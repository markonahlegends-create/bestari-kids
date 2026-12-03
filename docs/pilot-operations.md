# Operasional pilot dewasa Bestari Kids

## Status

Pemilik mengonfirmasi recovery email → kata sandi baru → login ulang dan pilot
2–3 tester sudah selesai. Penggunaan siswa tetap belum dibuka.

### Antispam aktif di database

- Jeda **60 detik** antar kiriman baru/kirim ulang revisi per akun.
- Maksimum **10 kiriman/revisi dalam 24 jam berjalan**, dihitung bersama.
- Penghapusan kiriman tidak menghapus penghitung. Kegagalan validasi transaksi
  tidak menghabiskan kuota. Advisory transaction lock menserialkan pemeriksaan
  per akun, termasuk permintaan dari tab lain.
- Moderasi/publikasi admin bukan kiriman baru dan tidak terkena kuota ini.
- Ini batas keamanan pilot, **bukan** aturan editorial satu karya per dua hari.
  Tidak ada batas panjang editorial baru. Spasi dalam teks tetap dihitung.
- Pembatasan tidak mencakup signup multi-akun/IP, likes/komentar (belum aktif),
  atau serangan volumetrik. SSO dan email confirmation jangan dinonaktifkan.

### Monitoring minimal aktif

Panel admin menampilkan ringkasan 24 jam per kode dan halaman, diperiksa tiap
menit saat panel terbuka. Penulisan berasal dari kegagalan load data, tulis
kiriman/revisi, moderasi/publikasi, dan error boundary halaman. Pembatasan
antispam yang diharapkan tidak dihitung sebagai kegagalan aplikasi.

Tidak menerima isi error mentah, stack, email, judul/isi karya, URL atau token.
Server mengaitkan event dengan ID akun untuk RLS/rate-limit; ini data operasional
pseudonim, **bukan data anonim**. Admin hanya mendapat agregat, bukan ID akun.
Tidak ada vendor telemetry eksternal. Anonymous/session habis, kegagalan login,
error layout root, outage DB, atau browser yang ditutup bisa tidak tercatat.
Maksimal 5 event/menit/akun, dengan deduplikasi kode/halaman di client 60 detik.
Event >30 hari dibersihkan saat ada laporan baru (opportunistic, bukan cron).

**Panel bukan uptime monitor dan tidak mengirim alarm email.** Operator membuka
panel setiap hari selama pilot, serta memeriksa log deployment/auth di dashboard
penyedia bila ada masalah. Jika hitungan meningkat: catat kode, waktu, halaman;
ulangi dengan data fiktif; jangan menyalin karya/token ke laporan. Jika backend
mati, panel juga dapat mati—periksa status layanan secara terpisah.

## Backup: status jujur

**Backup offsite aktual dan full restore belum dieksekusi oleh agen.** Lingkungan
ini tidak memiliki koneksi DB operator/alat dump yang diperlukan, dan konektor
tidak menawarkan API backup. Tidak meminta password DB di chat, membuat key
server baru, atau menaruh data backup di Git. Rencana/fitur backup otomatis
provider belum diverifikasi; jangan menganggap free tier memiliki PITR.

Yang tersedia:
- Seluruh skema aplikasi/versioning dalam migrations Git (bukan backup data).
- `scripts/backup-pilot.sh`: export public + auth + supabase_migrations ke custom
  pg_dump, langsung dienkripsi age tanpa file plaintext sementara. Menolak host
  selain dedicated pilot dan direktori output dalam repo. ACL disertakan.
- Live SQL drill fixture: snapshot JSON satu baris fiktif lalu restore ke tabel
  temporary dengan struktur/check yang sama dan bandingkan seluruh field.
  **Bukan simulasi pemulihan seluruh Supabase**, seluruh transaksi di-rollback.

### Menyiapkan backup offsite (operator)

1. Pilih pemilik backup dan vault/offsite yang disetujui. Usulan pilot: backup
   harian dan sebelum migrasi besar; retensi 7 harian + 4 mingguan; target RPO
   24 jam/RTO 4 jam masih target, belum terbukti.
2. Di komputer operator tepercaya, instal PostgreSQL client sesuai versi server
   (dukungan `PGSSLROOTCERT=system`, PostgreSQL 17+) dan age. Buat kunci age;
   simpan private key terpisah dari vault. Simpan hanya public recipient di env.
3. Ambil host/DB user dari pengaturan dedicated project. Script mengizinkan direct host
   `db.brgxbnpndnlsenfesliy.supabase.co` dengan user `postgres`, atau session
   pooler yang dikonfirmasi pemilik: `aws-1-ap-southeast-1.pooler.supabase.com`
   dengan user `postgres.brgxbnpndnlsenfesliy`. Keduanya wajib port 5432 dan DB
   `postgres`; host shared saja tidak cukup untuk mengidentifikasi project.
   Jangan gunakan transaction pooling (misalnya port 6543).
4. Atur `PGHOST`, `PGUSER`, `PGDATABASE=postgres`, `PGPORT`, `AGE_RECIPIENT`,
   `BACKUP_DIR` di environment lokal. Simpan DB password di `.pgpass` mode 0600
   atau pengelola rahasia lokal—jangan chat, Git, argumen command, atau screenshot.
   Gunakan TLS verify-full; jangan mematikan verifikasi sertifikat untuk memaksa.
5. Jalankan `bash scripts/backup-pilot.sh`. Kegagalan pg_dump harus ditangani,
   jangan menyatakan berhasil hanya karena file ada. Verifikasi checksum dan
   decrypt stream ke `pg_restore --list` pada mesin aman untuk validasi format.
6. Salin ciphertext dan checksum ke offsite. Jangan hapus backup lama sampai
   backup baru terverifikasi. Audit akses vault dan uji akses kunci terpisah.

### Full restore drill (masih perlu operator)

- Hanya pada lingkungan terisolasi yang disetujui; **jangan restore ke live**.
- Target harus kompatibel PostgreSQL/Supabase roles/extensions/auth. Dump skema
  aplikasi/auth bukan salinan konfigurasi SMTP, secrets, Edge Functions, Storage
  objects, pengaturan Auth, atau seluruh internal provider. Catat konfigurasi
  non-secret secara terpisah; credentials dipulihkan dari secret manager.
- Jangan replay skema/auth mentah ke project managed baru tanpa peninjauan;
  konflik objek bawaan, grants, trigger, dan user dapat merusak target.
- Decrypt hanya pada host aman. Tentukan dependency order dan petakan managed
  roles. Jangan memakai `--clean` di live. Jangan mengeksekusi fungsi pengirim
  email/trigger publikasi saat rehearsal tanpa pengamanan target.
- Periksa row counts dan relasi profiles/auth/submissions/notifications; uji RLS
  anon/member/admin, RPC revisi, alias unik, status privat/publik dan rate-limit.
  Ekspor data real tidak boleh dipakai sebagai fixture di repo/CI.
- Catat waktu mulai/selesai, hasil validasi, versi skema, checksum, operator,
  RPO/RTO aktual. Klaim backup siap baru setelah restore lengkap lulus.

## Hasil uji perubahan ini

`supabase/tests/pilot_operations.sql` lulus di DB live: cooldown, anti-bypass
hapus, throttle revisi, kuota harian dan expiry, akun independen, telemetry
privat/terbatas, member tidak bisa akses agregat, fixture restore round-trip.
Seluruh fixture di-rollback; konten yang sudah ada tidak disentuh.

Browser lokal memakai fixture API (bukan E2E production): **13/13 skenario lulus**. Ditambahkan uji
rate-limit mempertahankan draft serta panel agregat admin. Lint/build dan
browser suite dijalankan ulang sebelum deploy. SMTP tidak diubah.
