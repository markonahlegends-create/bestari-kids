# Pencarian dan pagination pilot

## Fitur
- Daftar diambil langsung dengan filter, `count: exact`, dan range **10 baris**
  per halaman dari Supabase/PostgREST. Tidak mengunduh seluruh karya ke browser.
- Kiriman saya: judul (case-insensitive) + status semua/menunggu/revisi/disetujui.
- Admin: pilih pencarian judul ATAU alias + filter moderasi yang sudah ada.
  Pencarian alias hanya melalui profil yang boleh dibaca menurut RLS. Lookup
  dibatasi 101 UUID; >100 cocok meminta pencarian lebih spesifik, bukan memotong
  hasil diam-diam. Hasil kosong menggunakan in.() untuk tidak mencocokkan UUID.
- Galeri: judul + rubrik. Tetap hanya membaca view publik yang aman.
- Cari lewat submit/Enter; bukan mengirim kueri pada setiap ketikan.
  Maksimum masukan 100 karakter. %, _ dan backslash diperlakukan literal.
- Mengubah pencarian/filter kembali ke halaman pertama. Tombol sebelumnya/
  berikutnya mengikuti jumlah hasil; urutan waktu terbaru dengan ID sebagai
  tie-breaker. Halaman kosong akibat penghapusan diturunkan ke halaman valid.
- Simpan/moderasi/hapus memuat ulang hasil agar hitungan dan filter konsisten.
- Draft karya tidak ikut direset saat mencari/pindah halaman. Catatan admin
  yang belum dikirim dipertahankan dalam memori saat berganti halaman/filter,
  bukan disimpan lintas reload/perangkat.
- Ringkasan kartu dashboard/admin secara eksplisit berlabel **halaman ini**.
  Rekap peserta galeri juga hanya hasil halaman/filter aktif, bukan ranking
  global. Total hasil pencarian merupakan hitungan database yang sesuai filter.
- Request lama diabaikan saat request baru selesai (gallery effect cleanup,
  dashboard/admin request sequence). Tidak mengubah RLS atau menambahkan RPC.

## Verifikasi
Lint/build production lulus. Browser suite 25/25 lulus pada build lokal dengan
API fiktif (bukan E2E akun Supabase produksi). Termasuk matrix 10 route/state x
4 viewport, regresi draft/auth/moderasi dan skenario baru:
- 23 baris → range 10, halaman 2, reset filter, pencarian karakter literal,
  draft tetap utuh, error dan pemulihan.
- Lookup alias admin dibatasi dan user_id filter dikirim ke database.
- Galeri 12 baris → 10+2, reset halaman oleh rubrik, judul/rubrik di query,
  tie-break order dan hasil kosong.

## Batas
Offset pagination dapat bergeser bila baris baru masuk/dihapus di tengah
navigasi; Muat ulang membaca kondisi terbaru, bukan snapshot historis.
Exact count dan ilike substring masih melakukan kerja di database; ini bukan
benchmark skala besar. Pertimbangkan index trigram/keyset pagination ketika
volume pilot benar-benar memerlukannya. Notifikasi tetap maksimal 50 terbaru.
Pencarian tidak mencakup isi karya/email dan tidak memperluas akses data.
SSL/backup tetap ditunda dan akses siswa tetap belum dibuka.
