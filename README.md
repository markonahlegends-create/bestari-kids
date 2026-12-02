# Bestari Kids — Ruang Pamer

**BERKARYA DAN BERSENANG-SENANG**. Prototipe responsif untuk kanal apresiasi seni dan budaya bagi pelajar. Arah visual: **Ruang Pamer**.

## Status saat ini

- Demo Next.js memakai data contoh fiktif; papan peserta hanya menampilkan alias dan poin sintetis.
- Form Masuk/Daftar kini dapat dicoba sebagai simulasi lokal; gunakan alias dan kata sandi demo. Tidak ada akun nyata, backend, unggah karya, komentar, atau penyimpanan poin; Supabase belum dihubungkan.
- Jangan masukkan nama lengkap, sekolah, kontak, kata sandi asli, atau karya siswa. Isian demo hanya bertahan di memori tab dan hilang saat halaman dimuat ulang.
- Branch aktif `arena/2f6357bf-bestari-kids` sudah dipush ke GitHub.
- Deploy production Vercel untuk commit `359db79` berstatus **READY/PROMOTED** pada [bestari-kids.vercel.app](https://bestari-kids.vercel.app), tetapi ditandai privat/protected; akses umum belum terverifikasi. Auto-deploy dari push Git saat ini nonaktif.
- Pendaftaran, publikasi identitas, atau leaderboard peserta nyata menunggu tinjauan hukum/privasi, persetujuan wali, moderasi, serta kesiapan keamanan dan operator.

## Menjalankan demo lokal

```bash
npm install
npm run dev
```

Buka alamat lokal yang dicetak oleh Next.js. Pemeriksaan proyek:

```bash
npm run lint
npm run build
```

## Dokumen

- [Evaluasi konsep dan revisi (v2.2)](docs/konsep-bestari-kids-v2.md) — riset, aturan usia, rancangan poin/reward, batas pilot, keamanan, stack, dan roadmap.
- [Moodboard “Ruang Pamer”](docs/moodboard-bestari-kids.jpg)
