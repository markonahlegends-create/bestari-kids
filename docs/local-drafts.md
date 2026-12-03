# Draft lokal pilot

## Lingkup

Tahap ini mengerjakan prioritas draft lokal. Pencarian/pagination dan audit
aksesibilitas menyeluruh masih tahap berikutnya. Tidak ada perubahan database,
SSL, SMTP, kuota antispam, atau status backup offsite.

## Perilaku

- Browser localStorage, kunci versi + UUID akun + ID kiriman revisi atau `new`.
- Menyimpan judul, kategori, teks dan waktu simpan, tanpa kredensial/email.
- Autosave setelah perubahan formulir dirender, tanpa timer debounce.
- Draft yang ditemukan tidak otomatis menimpa formulir: pilih Pulihkan draft
  atau Hapus draft & kosongkan formulir; input/kirim dikunci selama pilihan ini.
- Draft revisi dipulihkan setelah membuka tombol revisi pada kiriman terkait.
- Mengirim berhasil menghapus draft terkait; draft kiriman lain tidak dihapus.
  Gagal kirim/rate-limit mempertahankan teks/draft.
- Draft tetap ada sesudah logout. Data formulir/state akun lama dikosongkan
  saat logout/ganti akun. Namespace bukan kontrol akses terhadap pemilik browser.
- Draft lewat 7 hari dihapus saat formulir terkait dibuka, bukan purge terjadwal.
- Perubahan dari tab lain menghentikan autosave tab ini, tanpa menimpa teks di
  memori. Salin teks yang ingin disimpan sebelum reload/rekonsiliasi manual.
- Browser menolak storage, JSON rusak, atau storage penuh menampilkan peringatan.
  Pengguna tetap bisa mengirim server; jangan menganggap autosave berhasil.

## Privasi dan batas

Plaintext localStorage, tidak terenkripsi/tidak sync lintas perangkat. Orang
atau ekstensi dengan akses browser dapat membaca isi. Gunakan hanya data fiktif,
hapus pada perangkat bersama. Clear browser data menghapus draft. Ini bukan
backup database, tidak menjamin tersimpan saat browser crash sebelum efek render
selesai, dan tidak mengatasi masalah koneksi backup/SSL yang ditunda.

## Verifikasi

Lint dan build lulus. Browser suite **21/21 lulus** pada build production lokal
menggunakan API fiktif; bukan E2E production/Supabase login sungguhan.

Tambahan 8 skenario: reload dan explicit restore; namespace akun lain; pemisahan
new/revision dan pembersihan hanya draft revisi setelah berhasil; hapus dengan
konfirmasi; expiry; kegagalan storage mempertahankan teks; konflik tab; viewport
390px tanpa horizontal overflow dan tombol fokus keyboard. Ini pemeriksaan
aksesibilitas terbatas, bukan audit WCAG menyeluruh.

## Uji pengguna setelah deployment

1. Login tester dewasa, tulis judul/teks fiktif; tunggu label tersimpan.
2. Reload → pilih Pulihkan draft → pastikan judul/kategori/teks sesuai.
3. Kirim atau hapus draft → reload, pastikan draft terkait tidak ditawarkan lagi.
4. Pada perangkat bersama, hapus draft sebelum keluar akun. Jangan menyimpan
   nama, kontak, karya siswa, atau kredensial di formulir.
