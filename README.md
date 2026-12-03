# Bestari Kids — Ruang Pamer

**BERKARYA DAN BERSENANG-SENANG.** Aplikasi Next.js untuk kanal apresiasi seni dan budaya. Tampilan publik memakai ilustrasi dan poin fiktif; dashboard akun kini terhubung ke Supabase.

## Status pilot live

- **Pilot hanya untuk tester dewasa** dengan akun email milik sendiri dan karya/data fiktif. Jangan gunakan akun siswa, nama sekolah, kontak, foto, karya nyata pelajar, atau data pribadi lain.
- Pendaftaran memakai email/kata sandi dan meminta konfirmasi email. Pernyataan usia di formulir adalah **self-attestation**, bukan verifikasi usia atau izin memakai layanan untuk siswa.
- Dashboard pengguna menyimpan kiriman teks privat; dashboard admin dapat memberi catatan, menyetujui secara privat, meminta revisi, dan menayangkan karya satu per satu.
- Halaman `/karya` hanya membaca view publik terkurasi yang mengembalikan judul, teks, rubrik, tanggal terbit, dan alias. Akses anonim ke tabel profil dan kiriman mentah telah dicabut.
- Unggah gambar/video, komentar, poin aktif, hadiah, dan penggunaan oleh siswa belum dibuka. Penghitung karakter teks menyertakan spasi dan baris baru; belum ada batas panjang.
- Project Supabase khusus pilot aktif. Pemilik sudah mengonfirmasi SMTP dan alur pemulihan akun lengkap berhasil diuji; pantau kuota pengiriman Gmail selama pilot.
- Admin awal telah diaktifkan dan alur revisi/publikasi sudah diuji pemilik. Bootstrap tidak boleh dipakai untuk menambah admin kedua. Jangan membagikan kata sandi.
- Deploy Vercel masih menggunakan perlindungan SSO. Preview untuk branch ini: [bestari-kids-git-arena-2f-ea846b-markonahlegends-2875s-projects.vercel.app](https://bestari-kids-git-arena-2f-ea846b-markonahlegends-2875s-projects.vercel.app). Tester harus memiliki akses Vercel; jangan membuka akses umum tanpa keputusan terpisah dan kesiapan mitigasi penyalahgunaan.
- Pendaftaran siswa, publikasi karya/identitas anak, atau peluncuran terbuka menunggu tinjauan hukum/privasi, dasar pemrosesan dan persetujuan yang sesuai, minimisasi data, moderasi, serta kesiapan operator.

## Kelengkapan pilot terbaru

- Admin: filter status, inbox kiriman/revisi masuk, tautan detail dan riwayat.
- Pengguna: revisi kiriman yang dikembalikan, notifikasi privat, detail/riwayat.
- Pemulihan akun: `/auth/forgot` dan `/auth/reset`; email recovery masih perlu uji
  delivery dan end-to-end. Gunakan browser/origin yang sama karena PKCE.
- Riwayat hanya mencatat kejadian sejak notifikasi aktif, bukan seluruh masa lalu.
- Panduan SMTP aman dan acceptance production: `docs/production-pilot-checklist.md`.

## Pengamanan operasional pilot

- Batas DB: jeda 60 detik + 10 kiriman/revisi per akun per rolling 24 jam. Bukan
  aturan editorial. Menghapus kiriman tidak mereset kuota.
- Admin mendapat panel ringkasan error 24 jam (label/halaman/agregat saja), bukan
  uptime monitor atau alarm email. Tidak ada telemetry anonim/vendor eksternal.
- Prosedur, batasan, dan hasil uji: `docs/pilot-operations.md`.
- Export terenkripsi: `scripts/backup-pilot.sh`, dijalankan operator di mesin aman.
  **Backup offsite aktual/full restore belum diverifikasi**; drill saat ini hanya
  round-trip fixture temporary. Jangan menganggap data live sudah punya backup.

## Draft lokal

Dashboard menyimpan draft fiktif per akun/per kiriman di browser. Pemulihan
memerlukan pilihan pengguna; tersedia tombol hapus. Plaintext, bukan backup atau
sinkronisasi, tetap ada sesudah logout: hapus saat memakai perangkat bersama.
Detail dan hasil uji: `docs/local-drafts.md`. Pencarian/pagination masih menyusul.

## Menjalankan lokal

Buat `.env.local` berisi URL Supabase dan publishable key **publik** untuk project pilot; jangan pernah menaruh service-role key di browser atau repo.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-key>
```

Kemudian:

```bash
npm install
npm run dev
```

Pemeriksaan proyek:

```bash
npm run lint
npm run build
```

## Struktur layanan

- `app/auth` — pendaftaran, masuk, dan callback konfirmasi email.
- `app/dashboard` — kiriman privat milik akun.
- `app/admin` — antrean dan moderasi untuk admin.
- `app/karya` — galeri publik dengan alias dan teks yang disetujui serta diterbitkan.
- `supabase/migrations` — skema, RLS, dan view publik terkurasi.
- `supabase/functions/bestari-admin-bootstrap` — promosi admin pertama satu kali dengan allowlist email.

## Dokumen

- [Evaluasi konsep dan revisi (v2.2)](docs/konsep-bestari-kids-v2.md) — arah produk, aturan, risiko, dan roadmap.
- [Moodboard “Ruang Pamer”](docs/moodboard-bestari-kids.jpg)
