# Audit dan perapian UI/UX

## Cakupan
Beranda, login, daftar, lupa/reset password, callback gagal, galeri publik,
dashboard anggota, admin, dan detail/riwayat karya. Tidak mengubah akses siswa,
moderasi, database, autentikasi, atau menambahkan fitur sosial.

## Temuan dan tindakan
- **Tinggi:** class utama autentikasi tidak memiliki deklarasi CSS. Dibuat
  layout dua kolom desktop/satu kolom HP, kartu form, tombol password berposisi
  benar, consent, disclosure dan feedback. Informasi pilot tetap terlihat.
- **Tinggi:** navigasi beranda melebar di tablet; kolom apresiasi memiliki
  minimum 440px sehingga keluar viewport 768px. Breakpoint layout ringkas
  dipindah ke 1000px, bukan menutupi masalah dengan overflow hidden.
- **Sedang:** teks dashboard/galeri 8–12px, input 12px. Diperbesar menjadi
  label/meta 11–14px, teks karya 15–16px, input 16px (menghindari autozoom HP).
- **Sedang:** panel notifikasi, operasional, filter admin dan detail memakai
  sebagian gaya default. Disamakan heading, spacing, padding, border/radius,
  tautan dan lebar baca. Kartu statistik disusun vertikal saat HP.
- **Sedang:** feedback sukses dan spinner tidak memiliki gaya global yang
  dapat diandalkan lintas route. Ditambahkan primitive global dan disabled state.
- **Sedang:** ikon safety beranda melebar karena selector div terlalu umum.
  Selector dibatasi ke konten, bukan ikon.
- **Aksesibilitas:** focus ring input/select/textarea, tombol utama >=44px,
  skip link workspace, accessible name logout saat teks disembunyikan di HP,
  dan reduced-motion yang sudah ada dipertahankan. Bukan sertifikasi WCAG.

## Verifikasi
- Lint dan production build lulus.
- 21 regression scenario draft/auth/moderasi tetap lulus setelah perubahan awal.
- Matrix responsive 10 route/state x 4 viewport (360,390,768,1440px) lulus:
  tidak ada horizontal overflow dan semua input terlihat >=16px.
- Screenshot lokal ditinjau untuk auth HP, dashboard HP, admin desktop,
  beranda desktop. Screenshot memakai fixture fiktif, bukan data pemilik.
- Perubahan final diuji ulang dengan suite lengkap sebelum publish.

## Batas dan tindak lanjut
Pengujian menggunakan Chromium/build production lokal + API intersep, bukan
E2E Supabase production. Tidak mengklaim mencakup seluruh kombinasi browser,
keyboard/screen reader, kontras, zoom, data ekstrem atau seluruh state jaringan.
Disarankan acceptance di Safari/Chrome HP pemilik dengan teks fiktif. Fitur
pencarian/pagination dan masalah backup/SSL tetap di luar perubahan ini.
