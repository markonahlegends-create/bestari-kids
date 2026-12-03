# Review UI/UX dan kesiapan publikasi — Bestari Kids

## Kesimpulan
**Layak untuk uji pengguna terbatas dari sisi UI; belum direkomendasikan untuk promosi publik luas yang melibatkan data anak.** Perbaikan navigasi dan tata letak di bawah sudah diimplementasikan. Identitas pengelola, kebijakan privasi/retensi, surat persetujuan final, serta pengujian unggah nyata masih menjadi pekerjaan sebelum peluncuran luas. Penilaian ini bukan sertifikasi aksesibilitas, legal, keamanan, atau audit performa perangkat nyata.

## Metode dan cakupan
- Eksplorasi browser pada build produksi lokal dengan API/auth fixture fiktif; tidak membuat data anak atau pengiklan nyata.
- 27 URL/varian alur pada 360, 390, 768, 1440 piksel (108 pemeriksaan): beranda, galeri, detail karya, redaksi, kerja sama, login, pendaftaran, lupa/reset sandi, callback, dashboard ringkasan/kiriman/pesan, profil, unggah, detail privat, admin antrean/statistik/komentar/pesan, review peserta, operasional statistik/redaksi/iklan/akun/kerja sama, dan 404.
- Pemeriksaan overflow horizontal, label kontrol terlihat, URL tab, reload, Back, pemisahan loading/error/empty, retry, serta pemeriksaan visual screenshot mobile galeri dan dashboard dengan data fixture.
- Regresi terpisah: navigasi peserta/admin, revisi, slot sidebar/tengah/akhir artikel, kepadatan galeri, bacaan lengkap, gambar gagal dan karya ditarik. Bukan setiap kombinasi status/role/browser/perangkat.

## Temuan dan tindakan langsung
| Prioritas | Temuan | Perbaikan |
|---|---|---|
| Tinggi | Tab hilang saat reload/Back, sulit membagikan tautan ke tugas | Hook URL-backed `useWorkspaceView`; `?view=kiriman`, `?view=pesan`, admin `?view=comments`, dan operasi `?tab=editorial`. Mendukung bookmark, reload, Back/Forward. |
| Tinggi | Sidebar mobile mengulang tab dan menu bawah, menunda konten | Sidebar duplikat dihilangkan pada mobile; header menjadi satu baris. Task tabs dan dock tetap tersedia. |
| Tinggi | Form pencarian/filter galeri sangat panjang sebelum karya pertama | Cari/filter dalam disclosure berlabel; pagination dan jumlah hasil tetap terlihat. Pembuka galeri dan banner dipadatkan. |
| Sedang | Menu mobile tidak menandai detail karya, tab Konten salah ditandai Statistik | Penanda aktif mengikuti halaman detail dan tab operasional; perubahan view memberi notifikasi ke dock. |
| Sedang | Artikel redaksi sempat menampilkan kosong saat masih loading; tidak ada retry | Loading, empty, error dipisahkan; tombol Muat ulang artikel. |
| Sedang | Tautan profil mengajak nonadmin ke panel admin | Tautan panel admin pada profil hanya untuk role admin. Database authorization tetap otoritas utama. |
| Sedang | Tautan inbox ke ID karya tidak menjamin item ada di halaman antrean saat ini | Tautan detail privat menjadi tujuan yang jelas, bukan lompat ke kartu yang belum dimuat. |
| Sedang | Halaman tidak ditemukan generik, pemulihan kurang jelas | 404 berbahasa Indonesia dengan tujuan Beranda, Karya, Dashboard. Error boundary mendukung callback reset/retry dengan reload fallback. |
| Sedang | Fokus keyboard dan gerakan belum konsisten | Focus-visible global, prefers-reduced-motion; hit area mobile utama minimal 44px. Bukan pernyataan seluruh tautan situs lulus WCAG. |
| Rendah | Keterangan galeri masih menyebut peserta dewasa saja / karya uji | Disesuaikan dengan alias akun pendamping dan karya terbit; identitas privat tetap tidak ditayangkan. |

## Hal yang dipertahankan
- Karya publik utuh di halaman baca; galeri hanya cuplikan, bukan pemotongan data.
- Teks baca mobile 17px, kontrol form 16px; tidak mengejar kepadatan dengan membuat semua teks kecil.
- Tidak memakai pop-up iklan atau iklan menutup karya. Lima tipe penempatan berlabel; isi karya kompetisi tidak disisipi iklan di tengah.
- Foto/identitas privat, persetujuan, moderasi dan perhitungan poin server tidak diubah oleh audit visual.

## Hasil pengujian
- ESLint tanpa error/warning dan production build lulus.
- `tests/browser-review.mjs`: 108 pemeriksaan varian/ukuran, navigasi URL+reload+Back, redaksi lambat/gagal/kosong+retry lulus.
- `tests/browser-navigation.mjs`: tiga skenario member/admin/responsive+iklan lulus.
- `tests/browser-reading.mjs`: baca lengkap, tiga ukuran, gambar gagal, penarikan karya lulus.
- Screenshot mobile diperiksa secara visual setelah data fixture selesai dimuat. Tidak dipakai sebagai bukti performa atau data produksi.
- Fixture lama yang mengasumsikan semua bagian dashboard terlihat sekaligus bukan suite penerimaan UI terbaru; `npm run test:browser` kini memakai suite review+navigasi+bacaan, suite historis tetap tersedia sebagai `test:browser:legacy`.

## Penghalang peluncuran luas (belum ditutup oleh audit ini)
1. Lengkapi nama badan/pengelola, kontak resmi, kebijakan privasi, retensi dan proses penghapusan, serta persetujuan wali final. Tidak boleh menganggap template draf sudah siap legal.
2. Uji nyata akun dewasa terverifikasi: upload PDF, review admin, upload JPEG multi-halaman, publikasi dan penarikan dari browser/perangkat nyata. Tes fixture dan rollback SQL sebelumnya bukan pengganti byte-pipeline E2E.
3. Tetapkan prosedur pemeriksaan dokumen dan file berbahaya; antivirus otomatis belum tersedia.
4. Verifikasi backup/restore, monitoring operasional dan kanal dukungan sebelum penggunaan luas (backup/SSL sebelumnya ditunda pengguna).
5. Uji Safari iOS/Chrome Android fisik, keyboard virtual dan screen reader; audit otomatis dasar bukan sertifikasi aksesibilitas. Belum ada data Core Web Vitals lapangan atau tes load besar.

## Peningkatan setelah uji pengguna
- Ukur keberhasilan tugas: dapatkah pendamping menemukan profil → ajukan review → kirim karya tanpa bantuan? Gunakan pengamatan sukarela, jangan profiling anak.
- Pilih materi iklan per penempatan, jadwal tayang, dan pelaporan sebelum menjual kampanye berbasis impresi. Saat ini materi aktif yang sama dapat muncul pada beberapa slot; belum ada CTR/impresi iklan.
- Tambahkan pengelolaan retensi/penghapusan akun yang diaudit sebelum menambah fitur sosial lebih jauh.
