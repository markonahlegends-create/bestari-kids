# Bestari Kids — Evaluasi Konsep & Konsep Revisi (v2.2)

**Tanggal:** 2 Desember 2026
**Tagline:** “BERKARYA DAN BERSENANG-SENANG”
**Status (2 Desember 2026):** Cabang aktif `arena/2f6357bf-bestari-kids` kini memuat autentikasi Supabase email/password, dashboard pengguna, antrean moderasi admin, galeri publik terkurasi, serta RLS. Project Supabase khusus `bestari-kids-pilot` aktif; migrasi profil/submission dan view publik terbatas sudah diterapkan. Lint dan build lokal berhasil. Commit `63f16d5` dideploy sebagai preview Vercel `dpl_6saEBY2rGRBajaqwYkmCApMqWdXT` (**READY**, SSO-protected) di [alamat preview cabang](https://bestari-kids-git-arena-2f-ea846b-markonahlegends-2875s-projects.vercel.app); deployment production [bestari-kids.vercel.app](https://bestari-kids.vercel.app) masih versi lama. Email admin awal belum dikonfigurasi, SMTP kustom belum ada, dan alur email belum diuji. Pilot tetap hanya untuk tester dewasa/data fiktif; tidak ada data siswa.
**Disusun oleh:** Tim Arena (riset publik per Desember 2026)

> Dokumen ini adalah bahan diskusi, **bukan nasihat hukum**. Sebelum peluncuran, verifikasi seluruh poin kepatuhan kepada penasihat hukum dan Komdigi.

---

## 0. Ringkasan eksekutif

**Vonis:** Konsep ini punya niat yang sangat baik dan layak diuji sebagai prototipe data-fiktif. Tiga hal utama harus dibereskan **sebelum pilot dengan siswa nyata**.

### 1) Benturan regulasi untuk siswa di bawah 16 tahun — temuan paling penting

[PP 17/2025 (PP TUNAS)](https://peraturan.bpk.go.id/Download/377994/PP%20Nomor%2017%20Tahun%202025.pdf) dan [Permen Komdigi 9/2026](https://peraturan.bpk.go.id/Details/346040/permenkomdigi-no-9-tahun-2026) mengatur:

- Permen 9/2026 Pasal 30 menempatkan layanan jejaring/media sosial pada profil risiko tinggi, dengan mekanisme penetapan lain oleh Menteri. Karena Bestari Kids menggabungkan unggah karya dengan interaksi, **anggap sebagai berisiko tinggi sampai penilaian hukum dan penetapan resmi menyatakan lain**. Ini pendekatan konservatif, bukan keputusan klasifikasi resmi.
- Jika layanan secara resmi masuk kategori tersebut, ketentuan Pasal 30 tentang penonaktifan akun anak di bawah 16 tahun perlu dipatuhi.
- Pasal 29 membatasi akun menurut kelompok usia dan profil risiko: di bawah 13 tahun hanya pada layanan khusus anak berisiko rendah; 13–15 tahun hanya pada layanan berisiko rendah; 16–17 tahun dapat memakai layanan sesuai ketentuan dengan keterlibatan/persetujuan orang tua.

Target program mencakup **SD, SMP, SMA/MA, dan mahasiswa**; arahan baru membuka rubrik puisi untuk **TK/PAUD** juga. Pembukaan rubrik tidak otomatis memberi izin akses akun bagi anak usia dini: semua akses dan pemrosesan data anak tetap menunggu penilaian hukum/klasifikasi, persetujuan wali, serta kontrol yang sesuai. Bantuan guru tidak menggantikan persetujuan wali.

**Rencana peluncuran yang saya rekomendasikan (rinci di §3.1):**

1. Gunakan prototipe **data fiktif saja** untuk menguji tampilan, dashboard poin, rubrik, dan alur hadiah; prototipe lokal sudah tersedia, deployment publik masih menunggu gate.
2. Pendaftaran siswa dibantu orang tua/wali atau guru; orang tua/wali memberi persetujuan terpisah sebelum akun anak aktif. Untuk mahasiswa berusia 18+, akun dapat dibuat sendiri atau dengan bantuan.
3. Akun/akses langsung untuk anak di bawah 16 tahun baru dibuka setelah penilaian mandiri, tinjauan hukum, dan konfirmasi klasifikasi usia serta kepatuhan yang sesuai.
4. Free tier GitHub/Vercel/Supabase dapat dipakai untuk pilot teknis terbatas, sesuai keputusan Anda; kuota layanan tetap berlaku dan konfigurasi itu bukan unlimited maupun sepenuhnya open source. Pilot live sekarang memakai project Supabase khusus dan tetap terbatas untuk tester dewasa/data fiktif.

### 2) Sistem poin mudah dimanipulasi dan berisiko merusak motivasi berkarya

- **Share** paling bernilai (1 poin/share) padahal **paling tidak bisa diverifikasi** — ini celah manipulasi terbesar.
- Like dan komentar bisa dipompa lewat akun palsu atau saling-berbalas.
- Riset menunjukkan hadiah materiil yang "diharapkan" menurunkan motivasi intrinsik, terutama pada tugas kreatif: [Deci, Koestner & Ryan 1999](https://doi.org/10.1037/0033-2909.125.6.627) (128 eksperimen); [Amabile 1982](https://www.hbs.edu/faculty/Pages/item.aspx?num=7358) (anak yang bersaing memperebutkan hadiah menghasilkan karya yang dinilai **kurang kreatif**).
- [Sailer & Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w): gamifikasi berefek positif tapi kecil; yang paling efektif adalah **narasi + kolaborasi**, bukan peringkat individu.

**Solusi (rinci di §4):** poin tetap dipantau di dashboard siswa, tidak memberi poin untuk share, batasi interaksi agar tidak bisa mendominasi, dan jadikan **3 karya terbaik setiap bulan** hasil pilihan juri. Metrik retensi (tayangan, like, komentar) dicatat terpisah; pengaruhnya pada poin atau hadiah belum diputuskan. Status 100 poin sebagai milestone masih perlu konfirmasi.

### 3) "Gratis, unlimited, open source" tidak bisa dipenuhi sekaligus

Anda memilih **GitHub, Supabase, Vercel, dan free tier terkait** sebagai opsi pilot terbatas. Kini ada autentikasi email/password dan dashboard nyata di kode cabang ini, didukung project Supabase khusus dengan tabel profil/submission, RLS, dan view publik minimisasi data. Form demo hanya menerima teks fiktif dari tester dewasa; unggah dan komentar belum aktif. Deployment terbaru masih perlu dipublikasikan/diuji; Vercel SSO tetap aktif. Kuota dan syarat tetap berlaku—free tier bukan unlimited atau sepenuhnya OSS; rincian ada di §6.

### Ringkasan perubahan dari konsep awal

| Konsep awal | Konsep revisi | Alasan |
|---|---|---|
| Target akun untuk semua siswa | Program SD, SMP, SMA/MA, mahasiswa; rubrik puisi juga ditujukan untuk TK/PAUD. Akses akun bertahap menurut usia dan hasil legal review | Target rubrik bukan izin akses; bantuan guru tidak menggantikan persetujuan wali |
| Rubrik generik | 10 rubrik redaksi/karya peserta serta 5 rubrik video fase berikutnya | Aturan puisi/cerpen dicatat; video dan rubrik lain belum punya ketentuan penyerahan |
| Frekuensi & bentuk puisi/cerpen | Puisi min. 3 judul per kiriman; cerpen 1 judul; jeda unggah perlu dikonfirmasi; batas karakter cerpen belum final | Tidak diterjemahkan jadi rate limit sampai maksud dan satuan jelas |
| 10 share = 10 poin | Share = 0 poin; progres poin tampil di dashboard siswa | Share tidak dapat diverifikasi dengan andal |
| 10 komen = 2 poin | Komentar bermakna dimoderasi dan dibatasi | Mengurangi spam/perundungan |
| 100 poin → 10 karya poin terbanyak | 3 karya terbaik setiap bulan dipilih juri; komponen metrik retensi: tayangan, like, dan komentar | Aturan metrik serta pengaruhnya pada poin/hadiah belum ditetapkan |
| Reward dari poin | Poin/lencana untuk progres; hadiah bulanan dapat berupa uang tunai/alat tulis/alat lukis melalui sponsor | Hadiah bukan jaminan sampai sponsor, aturan, dan mekanisme wali disepakati |
| Gratis, unlimited, open source | GitHub branch aktif berisi autentikasi/dashboard Supabase; project khusus aktif dan RLS diterapkan; Vercel tetap SSO-protected; pilot hanya dewasa dengan data fiktif | Layanan gratis tidak unlimited dan tidak semuanya OSS |
| Keamanan (belum dirancang) | Model ancaman + kontrol + kepatuhan | Risiko spesifik platform anak |
| UI/UX (belum dirancang) | Design system "Ruang Pamer" | Konsistensi, aksesibilitas, seni |
| Responsif | Mobile-first + PWA | 84% pengguna internet RI lewat HP |

### Skor konsep awal

| # | Poin konsep | Skor | Catatan singkat |
|---|---|---|---|
| 1 | Kanal apresiasi seni & budaya | 5/5 | Niat kuat, relevan dengan kebijakan pendidikan |
| 2 | Akun siswa + reward poin | 3/5 | Perlu gating usia, persetujuan orang tua, verifikasi sekolah |
| 3 | Dashboard siswa + review admin | 4/5 | Sudah tepat; perlu SOP moderasi & audit |
| 4 | Formula poin | 2/5 | Share & komentar rawan manipulasi |
| 5 | Penghargaan bulanan + metrik retensi | 4/5 | 3 karya terbaik/bulan dipilih juri; retensi = tayangan, like, komentar; tata hitung dan pengaruhnya belum diputuskan |
| 6 | Reward karya terbaik | 4/5 | Sudah ada; perlu rubrik, kategori, hak cipta |
| 7 | Free, unlimited, open source | 2/5 | Tidak realistis; perlu rencana bertahap |
| 8 | Keamanan | 2/5 | Belum dirancang; ancaman spesifik anak belum dibahas |
| 9 | UI/UX seni tinggi & profesional | 3/5 | Belum dirancang; perlu design system |
| 10 | Responsif semua perangkat | 4/5 | Perlu mobile-first (84% pengguna internet RI lewat HP) |

### Keputusan pemilik konsep yang sudah dicatat

1. Kanal bernama **Bestari Kids** dan arah seni-budaya: disetujui.
2. Target program: **SD, SMP, SMA/MA, serta mahasiswa**; rubrik puisi juga mencakup **TK/PAUD**. Akun anak tetap bertahap menurut usia; akses di bawah 16 (termasuk TK/PAUD) menunggu tinjauan hukum/klasifikasi dan persetujuan wali.
3. Dashboard siswa menampilkan poin yang terkumpul dan riwayatnya agar progres berkarya terlihat.
4. Dasar poin revisi disetujui: karya disetujui +10 (maks. 3/bulan), 10 like valid +1, 10 komentar bermakna yang lolos moderasi +2; interaksi dibatasi dan share tidak berpoin. Detail cap dan definisi komentar masih usulan.
5. **3 karya terbaik tiap bulan mendapat reward** dan dipilih juri. Anda menetapkan metrik retensi berisi **tayangan, like, dan komentar**; bobot, validasi, periode, anti-manipulasi, serta pengaruhnya pada poin/hadiah belum diputuskan.
6. Hadiah yang diinginkan: uang tunai, alat tulis, atau alat lukis; sponsor masih dicari.
7. Free tier GitHub/Vercel/Supabase tetap opsi pilot terbatas. Cabang saat ini memakai project Supabase khusus untuk akun tester, submission privat, moderasi admin, dan view publik terkurasi. Deployment Vercel tetap SSO-protected; akses umum dan data siswa tetap menunggu gate keselamatan, hukum, operator, biaya, kuota, serta ketentuan.
8. Rekomendasi keamanan, arah desain "Ruang Pamer", dan responsivitas semua device: disetujui.

### Pengaman sebelum peluncuran terbuka

- Saat ini ada **deployment Vercel privat/protected** yang hanya memuat demo data fiktif. Akses publik dan pengumpulan data/karya nyata anak tetap menunggu persetujuan, klasifikasi usia, PSE, privasi, operator, moderasi, dan kesiapan biaya.
- Free tier dipakai hanya sesuai ketentuan penyedia; tidak disebut unlimited atau sepenuhnya open source.
- Penilaian bulanan dilakukan juri terpisah dari poin dashboard. Retensi mencakup tayangan, like, komentar; pengaruhnya belum diputuskan. Status 100 poin masih perlu konfirmasi.

---

## 1. Penilaian per poin

### 1.1 Kanal apresiasi seni & budaya — 5/5

**Kekuatan:** Fokus pada seni-budaya memberi diferensiasi yang jelas dari platform lomba umum. Apresiasi (bukan sekadar competitions) adalah posisi yang tepat.

**Peluang:**

- Selaras dengan **Profil Lulusan** 8 dimensi dalam [Permendikdasmen 10/2025 dan 13/2025](https://www.detik.com/edu/sekolah/d-8024208/profil-pelajar-pancasila-kini-ganti-istilah-jadi-profil-lulusan-apa-bedanya): keimanan & ketakwaan, kewargaan, penalaran kritis, kreativitas, kolaborasi, kemandirian, kesehatan, dan komunikasi. Ini memudahkan kolaborasi dengan sekolah.
- Indonesia memiliki keragaman seni-budaya yang sangat luas — platform bisa menjadi arsip kreativitas anak daerah.

**Catatan:**

- Saya menafsirkan "kanal" sebagai **platform web (galeri daring)**. Media sosial boleh menjadi alat amplifikasi, tetapi **karya anak tidak sebaiknya disebarkan oleh anak sendiri** ke medsos; kurasi dilakukan tim.
- Hindari menjadikan platform sebagai "mesin lomba". Nilai jualnya: **ruang tumbuh, umpan balik, dan pengakuan**, bukan piala.

### 1.2 Akun siswa & reward dari poin — 3/5

**Masalah:**

- Tidak ada pembahasan usia, persetujuan orang tua, dan verifikasi identitas.
- Tanpa verifikasi, satu siswa bisa membuat banyak akun → manipulasi poin.
- Reward yang terlalu "transaksional" menggeser fokus dari berkarya ke berburu poin.

**Rekomendasi:**

- Target mencakup SD, SMP, SMA/MA, mahasiswa, dan **rubrik puisi TK/PAUD**. Pendaftaran siswa dapat dibantu orang tua/wali atau guru; persetujuan wali tetap wajib. Perlu legal/policy gate khusus sebelum kelompok usia dini atau anak di bawah 16 mengakses layanan.
- Pisahkan **poin/lencana progres** dari **hadiah bulanan juri**. Hadiah boleh berupa uang tunai atau alat tulis/alat lukis sesuai keputusan Anda, tetapi poin tidak otomatis ditukar menjadi uang.
- Dashboard demo memperlihatkan jumlah poin, sumber/riwayat, dan progres. Sesuai arahan terbaru, ditambahkan mockup urutan peserta yang hanya memakai alias/angka fiktif; leaderboard nyata belum aktif dan tidak menentukan pilihan juri.
- Sediakan kontrol orang tua sesuai regulasi; pertimbangkan dashboard wali untuk persetujuan dan pemantauan.

### 1.3 Dashboard siswa + review admin — 4/5

**Kekuatan:** Alur "kirim → review → approve" sudah benar. Ini juga menjadi titik kontrol keamanan utama.

**Yang perlu ditambahkan:**

- Status karya: *draf → menunggu review → perlu revisi → disetujui → tayang → permintaan tarik → diarsipkan/dihapus*.
- Siswa dapat mengedit/menghapus draf dan karya yang perlu revisi; untuk karya yang sudah tayang, sediakan tombol **tarik/sembunyikan karya** di dashboard. Perubahan karya tayang diajukan sebagai revisi dan dimoderasi ulang; permintaan penghapusan segera menyembunyikan karya, lalu diproses sesuai jadwal retensi.
- **Alasan penolakan yang membangun** (bahasa ramah anak), dan hak untuk memperbaiki lalu mengirim ulang.
- Dashboard poin memperlihatkan total periode ini, detail poin per sumber, riwayat per karya/interaksi, target progres, dan pemberitahuan saat poin masuk/dikoreksi. Gunakan progres pribadi; hindari mempermalukan lewat peringkat publik.
- SLA review (mis. 3 hari kerja) dan **audit trail** semua keputusan moderator.
- **Beban moderasi** harus dihitung: 1.000 siswa × 3 karya/bulan = 3.000 karya/bulan. Pada 2 menit per karya = 100 jam/bulan. Ini biaya tersembunyi yang jauh lebih besar daripada biaya server. Mitigasi: pra-skrining otomatis, pra-review oleh guru, dan batas karya per bulan.

### 1.4 Formula poin — 2/5

| Komponen | Masalah |
|---|---|
| 1 karya disetujui = 10 poin | Mendorong **kuantitas**. Tanpa batas, siswa bisa mengirim karya seadanya. |
| 10 like = 1 poin | Nilai kecil (baik), tetapi bisa dipompa lewat akun palsu. Like juga bergantung pada besar-kecilnya jaringan pertemanan — tidak adil bagi siswa dari daerah kecil. |
| 10 komen = 2 poin | Mendorong komentar spam ("bagus!"), saling komentar, bahkan komentar negatif tetap dihitung. |
| 10 share = 10 poin | **Paling bermasalah.** (a) Tidak bisa diverifikasi dari sisi server; (b) paling mudah dimanipulasi (share ke akun sendiri); (c) mendorong anak menyebarkan karyanya ke medsos publik — bertentangan dengan keamanan. |
| — | Tidak ada batas (cap) per periode; tidak ada masa berlaku; tidak ada pembatalan poin. |

### 1.5 Penghargaan bulanan — 4/5

Keputusan Anda: **3 karya terbaik setiap bulan** menerima reward, dipilih juri berdasarkan rubrik, bukan total poin/like.

**Perlu konfirmasi:** konsep lama menyebut 100 poin dan 10 karya. Saya usulkan 100 poin menjadi milestone dashboard, bukan syarat nominasi. Perlu juga diputuskan apakah satu siswa boleh mendapat lebih dari satu karya pemenang per bulan.

Anda menetapkan **retensi = tayangan, like, dan komentar**. Belum ditentukan bobot, periode, definisi tayangan valid/unik, syarat komentar bermakna yang dihitung, atau apakah komponen dinormalisasi. Sampai aturan itu disetujui, metrik retensi tidak dipakai untuk menentukan pemenang.

### 1.6 Apresiasi untuk karya terbaik — 4/5

**Kekuatan:** Sudah membedakan antara "poin" dan "penghargaan" — ini desain yang sehat.

**Yang perlu ditambahkan:**

- Juri tetap (3–5 orang: pendidik seni, seniman, psikolog anak) + rubrik + penilaian buta (tanpa nama dan jumlah like).
- Gunakan 10 rubrik redaksi/karya dan 5 rubrik video yang diminta (§3.5). Ketentuan teknis per rubrik selain puisi/cerpen belum diberikan; video menunggu fase dan gate tersendiri.
- Hak cipta: siswa tetap pemilik karya; platform hanya mendapat lisensi non-eksklusif untuk menampilkan. Wajib ada pernyataan orisinalitas dan aturan soal karya buatan AI.
- Anda memilih opsi hadiah **uang tunai, alat tulis, atau alat lukis** dan akan mencari sponsor. Rekomendasi: hadiah tetap terpisah dari poin; umumkan nilai, kriteria, pajak/administrasi, dan penyerahan kepada penerima di bawah umur bersama orang tua/wali. Mintakan kajian hukum/pajak dan kebijakan safeguarding sponsor sebelum menetapkan uang tunai.

### 1.7 Free, unlimited, open source — 2/5

**Realitas:**

- Tidak ada layanan yang sekaligus gratis, tanpa batas, dan open source. Ketiganya saling meniadakan.
- Yang perlu dipisah: **lisensi open source** (kode) vs **layanan gratis** (hosting).

**Keputusan Anda:** untuk segera menguji purwarupa, gunakan free tier GitHub, Vercel, dan Supabase bila proyek terpisah tersedia. Ini praktis untuk demo, tetapi ada kuota, syarat non-komersial tertentu, dan ketergantungan layanan; detail serta batasannya ada di §6.

### 1.8 Keamanan — 2/5 (belum dirancang)

**Ancaman spesifik platform anak:**

| Ancaman | Dampak |
|---|---|
| Konten berbahaya (pornografi, kekerasan, CSAM) | Hukum dan reputasi; trauma anak |
| Perundungan siber lewat komentar | Kesejahteraan psikologis |
| Grooming oleh orang dewasa | Keamanan fisik anak |
| Kebocoran data pribadi anak (nama, sekolah, foto) | Pelanggaran UU PDP, risiko jangka panjang |
| Manipulasi poin (akun palsu, bot) | Program tidak adil, kehilangan kepercayaan |
| Pengambilalihan akun siswa/admin | Kerusakan reputasi, akses ke data anak |
| Serangan upload (file berbahaya, metadata GPS) | Bocornya lokasi rumah anak |

**Rekomendasi:** Model ancaman + kontrol wajib di §5. Keamanan harus dirancang sejak awal, bukan ditambal belakangan.

### 1.9 Desain UI/UX — 3/5 (belum dirancang)

**Rekomendasi:** Bangun **design system** sejak awal: palet, tipografi, komponen, pola interaksi, dan standar aksesibilitas. Arah seni yang saya usulkan: **"Ruang Pamer"** — hangat, tenang, seperti galeri ramah anak. Detail di §7.

### 1.10 Responsif di semua perangkat — 4/5

**Data:** [APJII 2026](https://inet.detik.com/cyberlife/d-8499661/pengguna-internet-indonesia-tembus-235-juta-penetrasi-81-72): 235,26 juta pengguna internet (81,72%); **84,31% mengakses lewat smartphone**, laptop 9,41%, tablet 2,39%, desktop 0,85%. Artinya: **mobile-first adalah keharusan**, bukan pilihan.

**Rekomendasi:** PWA (bisa dipasang, draf offline), kompresi gambar di perangkat, loading hemat kuota, dan mode tablet untuk penggunaan kelas. Detail di §7.4.

---

## 2. Temuan riset

### 2.1 Regulasi & perlindungan anak (Indonesia)

| Regulasi | Isi relevan | Dampak ke Bestari Kids |
|---|---|---|
| [UU 27/2022 (UU PDP)](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Data anak = data pribadi spesifik; Pasal 25: pemrosesan wajib dengan persetujuan orang tua/wali; pelanggaran data wajib diberitahukan dalam 3×24 jam | Persetujuan orang tua, DPIA, DPO, SOP insiden |
| [PP 17/2025 (PP TUNAS)](https://peraturan.bpk.go.id/Download/377994/PP%20Nomor%2017%20Tahun%202025.pdf) | 7 aspek risiko; privasi tinggi secara baku; larangan dark pattern, geolokasi presisi, dan pemrofilan anak; 5 kelompok usia (3–5, 6–9, 10–12, 13–15, 16–17); persetujuan orang tua (opt-in <17; 24 jam untuk <17, 6 jam opt-out untuk 17+) | Menentukan siapa yang boleh punya akun |
| [Permen Komdigi 9/2026](https://pasal.id/peraturan/permen/permenkomdigi-no-9-tahun-2026) | Pasal 29: kontrol orang tua wajib; Pasal 30: layanan jejaring/media sosial berprofil risiko tinggi dan kewajiban penonaktifan akun <16 jika layanan masuk kategori itu; penilaian mandiri dilaporkan ke Menteri | **Kendala utama konsep; klasifikasi Bestari Kids perlu pendapat hukum/kejelasan resmi** |
| [PP 71/2019](https://jdih.komdigi.go.id/produk_hukum/view/id/695/t/peraturan+pemerintah+nomor+71+tahun+2019) + [Permenkominfo 5/2020](https://jdih.komdigi.go.id/index.php/produk_hukum/unduh/id/759/t/peraturan+menteri+komunikasi+dan+informatika+nomor+5+tahun+2020) | PSE Lingkup Privat wajib daftar (Tanda Daftar PSE) sebelum digunakan; kewajiban moderasi konten | Daftar PSE lewat OSS |
| SAMAN (Komdigi) | Notifikasi: respons 12 jam (mendesak) / 24 jam; perintah takedown: **4 jam** (mendesak) / **24 jam** ([Tempo](https://www.tempo.co/politik/begini-proses-takedown-konten-digital-melalui-sistem-saman-komdigi-2093895), [Katadata](https://katadata.co.id/digital/teknologi/6ae843ba1e307/viral-keputusan-menteri-soal-konten-kena-takedown-4-jam-komdigi-buka-suara)) | Tim moderasi siaga; SOP takedown |
| [Permendikbudristek 46/2023 (PPKSP)](https://itjen.kemendikdasmen.go.id/web/semua-hal-tentang-pencegahan-dan-penanganan-kekerasan-di-satuan-pendidikan-yang-harus-diketahui-oleh-pendidik-orang-tua-dan-masyarakat/) | 7 bentuk kekerasan termasuk perundungan siber; sekolah wajib punya TPPK | Jalur eskalasi ke sekolah |
| [COPPA 2025 (FTC)](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule) — pembanding | Persetujuan terpisah untuk disclosure ke pihak ketiga; program keamanan tertulis; kebijakan retensi; verifikasi orang tua | Praktik baik yang bisa ditiru |

**Catatan waktu:** Permen Komdigi 9/2026 mengatur pelaporan penilaian mandiri dalam tenggat tiga bulan; perkiraan tenggat awalnya sekitar **6 Juni 2026**, yang sudah lewat pada tanggal dokumen ini. Sebelum membuka layanan, pastikan dengan penasihat hukum/Komdigi apakah kewajiban dan mekanisme penanganan untuk PSE baru berbeda—jangan menganggap ada masa tenggang otomatis.

**Prinsip desain dari [ICO Age Appropriate Design Code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/):** Kepentingan terbaik anak; privasi tinggi secara baku; minimalisasi data; tanpa geolokasi; tanpa profiling; tanpa nudge; alat pelaporan yang mudah diakses. PP TUNAS mengadopsi prinsip yang sama.

### 2.2 Motivasi & gamifikasi

| Temuan | Sumber | Implikasi |
|---|---|---|
| Hadiah materiil yang diharapkan menurunkan motivasi intrinsik (terutama tugas yang sudah menarik); **pujian verbal justru meningkatkan** (d ≈ +0,33) | [Deci, Koestner & Ryan 1999](https://doi.org/10.1037/0033-2909.125.6.627) | Poin jangan jadi alasan utama berkarya; **umpan balik kurator tertulis** lebih berharga daripada poin |
| Gamifikasi berefek positif tapi kecil (kognitif g=0,49; motivasional g=0,36; perilaku g=0,25); **narasi + kolaborasi** paling efektif | [Sailer & Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w) | Tambahkan cerita/tema budaya dan kerja sama kelas |
| Papan peringkat individu bisa mempermalukan siswa peringkat bawah | [Li dkk. 2024](https://onlinelibrary.wiley.com/doi/10.1111/jcal.13077) | Permintaan leaderboard dicatat; demo hanya memakai alias/angka fiktif. Sebelum melibatkan anak nyata, tinjau dampak, visibilitas minimum, kontrol wali, dan alternatif progres privat |
| Gamifikasi meningkatkan otonomi & keterhubungan, tapi dampak kecil pada kompetensi | [Xu dkk. 2024](https://link.springer.com/article/10.1007/s11423-023-10337-7) | Beri pilihan (kategori, tema), bangun komunitas |
| Anak yang bersaing memperebutkan hadiah membuat karya **kurang kreatif** | [Amabile 1982](https://www.hbs.edu/faculty/Pages/item.aspx?num=7358) | Kompetisi harus ringan; penghargaan jangan terlalu besar |
| Hadiah yang **tidak terduga** atau yang mendukung keterlibatan (mis. alat seni) bisa bersifat sinergi | [Amabile, Greater Good](https://greatergood.berkeley.edu/article/ITEM/how_your_work_environment_influences_your_creativity) | Bentuk reward: alat seni, lokakarya, pameran |

### 2.3 Keamanan aplikasi

- **[OWASP Top 10:2025](https://top10.owasp.org/2025/0x00_2025-Introduction/):** #1 Broken Access Control (termasuk SSRF), #2 Security Misconfiguration, #3 Software Supply Chain Failures (baru), #4 Cryptographic Failures, #5 Injection, #6 Insecure Design, #7 Authentication Failures, #8 Software/Data Integrity Failures, #9 Security Logging & Alerting Failures, #10 Mishandling of Exceptional Conditions (baru).
- **Supabase RLS:** setiap tabel di schema publik wajib RLS; kebijakan `using (true)` pada data privat = kebocoran; `with check` mencegah pengguna membuat baris milik orang lain; view secara baku melewati RLS; bucket privat + kebijakan per-folder pengguna ([dokumen resmi](https://supabase.com/docs/guides/database/postgres/row-level-security), [akses storage](https://supabase.com/docs/guides/storage/security/access-control)).
- **Moderasi gambar open source:** implementasi [arritgashi/nudity-detector](https://github.com/arritgashi/nudity-detector) dapat menjadi triase; verifikasi lisensi kode dan model/berat secara terpisah. **Tidak** mendeteksi CSAM. Untuk CSAM, perlu alur pencocokan hash dengan mitra berwenang dan pelaporan sesuai hukum; jangan mengandalkan model NSFW umum.
- **Moderasi teks Indonesia:** leksikon kata kasar + model klasifikasi. Dataset [Ibrohim & Budi 2019](https://github.com/okkyibrohim/id-multi-label-hate-speech-and-abusive-language-detection) berlisensi CC BY-NC-SA (non-komersial); dataset **indotoxic2024** (Apache-2.0, 28.448 baris; sumber: https://arxiv.org/abs/2503.00417) dapat dipertimbangkan setelah audit lisensi model/berat. Model hanya alat bantu — keputusan akhir tetap manusia.

### 2.4 Kapasitas layanan gratis (per akhir 2026)

| Layanan | Batas gratis | Catatan |
|---|---|---|
| [Supabase Free](https://supabase.com/pricing) | 50.000 MAU; DB 500 MB; storage 1 GB; egress 5 GB; file maks 50 MB; 500 ribu Edge Function; **pause setelah 7 hari tanpa aktivitas; tanpa backup otomatis** | Kuota dapat berubah; cek pricing resmi saat memilih. Storage 1 GB ≈ 2.500–4.000 karya (gambar WebP 250–350 KB). Ini yang pertama habis. |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 100 GB transfer; 1 juta CDN request; 1 juta function invocation; 4 CPU-jam; **5.000 image transformation/bulan**; hanya untuk **penggunaan personal non-komersial** | Jika dibangun konsultan berbayar atau dikelola lembaga, tidak memenuhi syarat Hobby. |
| [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) | 10 GB storage; 1 juta operasi tulis; 10 juta operasi baca; **egress gratis** | Bukan open source, tetapi paling hemat untuk media. |

### 2.5 Pengguna Indonesia

- 235,26 juta pengguna internet, penetrasi 81,72%; 84,31% lewat smartphone ([APJII 2026](https://inet.detik.com/cyberlife/d-8499661/pengguna-internet-indonesia-tembus-235-juta-penetrasi-81-72)).
- 17,2% responden menyebut harga kuota sebagai hambatan; 34% tidak punya perangkat ([APJII 2026](https://teknologi.bisnis.com/read/20260622/101/1982422/warga-ri-mayoritas-akses-internet-4-6-jam-sehari-penggunaan-wi-fi-meningkat-2026)).
- **Implikasi:** hemat kuota, ringan di HP kelas entry, dan jalur offline (lewat guru) untuk siswa tanpa perangkat.

---

## 3. Konsep revisi

### 3.1 Siapa yang bisa punya akun — keputusan arsitektur utama

```
                    ┌─────────────────────────────────────┐
                    │  Bestari Kids (unggah karya + like  │
                    │  + komentar) berisiko kuat masuk  │
                    │  kategori RISIKO TINGGI*          │    │
                    └──────────────┬──────────────────────┘
                                   │
              ┌────────────────────┴────────────────────┐
              │                                         │
   Menteri menetapkan                     Tidak ada ketetapan lain
   RISIKO RENDAH                          (tetap risiko tinggi)
              │                                         │
   ┌──────────┴──────────┐              ┌───────────────┴───────────────┐
   │ 10–12 thn: akun     │              │ 16–17 thn: akun individu      │
   │ 13–15 thn: akun     │              │ <16 thn: jangan buka akun/    │
   │ (persetujuan ortu)  │              │ akses sebelum legal clearance │
   └─────────────────────┘              └───────────────────────────────┘
```

\* Asumsi konservatif berdasarkan fitur unggah/interaksi; bukan klasifikasi resmi. Penetapan akhir mengikuti penilaian dan keputusan Komdigi.

**Target program:** siswa **SD, SMP, SMA/MA, serta mahasiswa**; rubrik **puisi** juga dibuka untuk peserta didik **TK/PAUD**. Penambahan TK/PAUD hanya memperluas sasaran konten, bukan izin akun. Rollout akses tetap harus mengikuti usia, profil risiko, dan persetujuan:

| Fase | Siapa | Bentuk |
|---|---|---|
| Demo/preview UI | Semua rubrik/jenjang sebagai persona demo | Profil, karya, tayangan, interaksi, dan akun seluruhnya fiktif; tidak menerima data anak |
| Uji pengguna awal setelah legal/policy gate | Mahasiswa 18+ dan staf dewasa | Akun uji nyata hanya untuk orang dewasa yang memberi persetujuan penggunaan uji coba |
| Setelah alur persetujuan dan kewajiban PSE siap | SMA/MA usia 16–17 | Akun siswa dibantu orang tua/wali atau guru; persetujuan wali tercatat sebelum aktif |
| Setelah penilaian resmi/pendapat hukum memastikan jalur yang sesuai | SMP usia 13–15 | Akses/akun hanya jika sesuai profil risiko, persetujuan, serta aturan yang berlaku |
| Setelah layanan dinyatakan memenuhi persyaratan khusus anak berisiko rendah | SD usia 6–12 | Akses hanya setelah gate; usia 6–9 dan 10–12 dipisah; persetujuan wali dan kontrol orang tua |
| Setelah penilaian khusus usia dini dan jalur hukum dikonfirmasi | TK/PAUD (khusus rubrik puisi) | Tidak ada akun/karya nyata sebelum clearance; desain dan pendampingan khusus usia dini |

**Mode Kelas — rancangan bersyarat, bukan jalan pintas regulasi:**

- Hanya dipertimbangkan setelah penasihat hukum/Komdigi mengonfirmasi secara tertulis bahwa alur guru-terkelola dapat digunakan untuk kelompok usia terkait.
- Guru terverifikasi membuat kelas; siswa tidak memiliki akun dan tidak berinteraksi langsung dengan platform. Pengumpulan data siswa tetap minimal.
- Guru mengunggah karya hanya setelah persetujuan orang tua/wali yang **terpisah untuk pemrosesan data dan publikasi karya** tercatat.
- Nama publik bawaan adalah alias acak, misalnya "Seniman Muda 024"; jangan tampilkan nama, sekolah, lokasi, atau umur pasti. Menampilkan nama pilihan memerlukan izin publikasi terpisah dari orang tua/wali dan persetujuan siswa.
- Poin dicatat per siswa di buku poin kelas; lencana dan sertifikat disampaikan guru/orang tua, bukan melalui profil publik.
- Orang tua dapat meminta penghapusan karya kapan saja.

**Penting:** tidak adanya akun siswa tidak otomatis mengeluarkan layanan dari cakupan PP TUNAS/UU PDP. Jika jalur guru-terkelola tidak dinyatakan patuh, siswa <16 tidak mengakses layanan; karya dapat dipamerkan melalui acara luring yang dikelola sekolah.

**Yang perlu disiapkan untuk penilaian mandiri:** tidak ada DM/follow/direktori pengguna; moderasi pra-tayang; verifikasi usia lewat sekolah; kontrol orang tua; tombol lapor; tanpa iklan, pelacak pihak ketiga, profiling, atau geolokasi presisi; pembatasan waktu penggunaan; audit berkala.

> Menteri berwenang menetapkan profil risiko. Pasal 30 ayat 4 juga mengatur penetapan daftar layanan jejaring/media sosial melalui Keputusan Menteri. Karena itu, klasifikasi Bestari Kids harus dianggap **belum pasti** sampai ada penilaian dan konfirmasi resmi; fitur maupun usia sasaran dapat perlu diubah.

### 3.2 Siapa yang menyelenggarakan

Rekomendasi: **yayasan/lembaga nirlaba** atau yayasan pendidikan, bukan perorangan. Alasannya: kemudahan daftar PSE, kontrak dengan sekolah dan sponsor, kepercayaan orang tua, dan pemisahan peran (pengembang, kurator, DPO). Jika konsep ini dijalankan oleh sekolah, sekolah dapat menjadi PSE.

### 3.3 Peran pengguna

| Peran | Hak akses |
|---|---|
| **Siswa TK/PAUD, SD/SMP di bawah 16** | Rubrik puisi dapat ditujukan pada kelompok ini; akses akun/karya nyata hanya setelah penilaian risiko dan jalur kepatuhan sesuai usia disetujui. Bantuan orang dewasa tidak menghapus batas usia |
| **Siswa SMA/MA 16–17** | Akun siswa; pendaftaran dapat dibantu orang tua/wali atau guru; persetujuan wali sebelum aktivasi; dashboard karya/poin, revisi/tarik karya, interaksi yang dimoderasi |
| **Mahasiswa/pengguna 18+** | Akun dewasa; dapat mendaftar sendiri atau dibantu; dashboard karya/poin dan fitur sesuai aturan komunitas |
| **Orang tua/wali** | Dapat memulai/mendampingi pembuatan akun; memberi/mencabut persetujuan, memilih izin publikasi secara terpisah, melihat aktivitas anak, membatasi komentar, mengunduh/menghapus data anak |
| **Guru** | Membantu pendaftaran dan verifikasi sekolah; pra-review karya, nominasi, lihat progres kelas. Bantuan guru tidak menggantikan persetujuan orang tua/wali |
| **Kurator** | Review & approve karya, menulis umpan balik, memilih Karya Pilihan |
| **Admin** | Kelola pengguna, sekolah, season, penghargaan, laporan |
| **DPO** | Akses audit log, penanganan permintaan hak data, pelaporan insiden |

### 3.4 Alur utama

```
Orang tua/wali atau Guru ──► membantu pendaftaran (akun anak yang memenuhi syarat)
                                          │
Sekolah ───────────────────► memverifikasi status siswa dengan kode acak
                                          │
Orang tua/wali ────────────► memberi persetujuan terpisah sebelum akun anak aktif
                                          │
Siswa (16–17) ─────────────► masuk ke akun sendiri; 18+ dapat mendaftar mandiri
                                          │
SD/SMP <16 ────────────────► belum dibuka sampai legal/policy gate disetujui
                                          │
Siswa yang diizinkan ──────► unggah karya (draf) ──► pra-skrining otomatis
                                      │
                         Guru (opsional) ──► pra-review
                                      │
                              Kurator ──► setujui / minta revisi / tolak
                                      │
                         Karya tayang ──► like & komentar (dimoderasi)
                                      │
                         Buku poin (server) ──► lencana, season, nominasi
```

### 3.5 Struktur program & rubrik

- **Periode poin (usulan awal):** akumulasi poin berlangsung dalam season 3 bulan; dashboard dapat menampilkan ringkasan bulan dan season secara terpisah. Panjang periode dan apakah poin di-reset perlu diputuskan sebelum pilot.
- **Periode penghargaan:** juri memilih 3 karya terbaik setiap bulan, terpisah dari jumlah poin. Metrik retensi yang komponennya tayangan, like, dan komentar dicatat sebagai konsep terpisah; pengaruh dan aturan hitungnya belum diputuskan.
- **Kelompok usia** mengikuti PP TUNAS: 3–5, 6–9, 10–12, 13–15, 16–17; akses tetap di-gate sesuai profil risiko dan usia.
- **Rubrik redaksi dan karya peserta:**
  1. **Kabar Kreatif** — berita dikelola redaksi.
  2. **Puisi** — karya peserta; termasuk TK/PAUD, SD, SMP, SMA sederajat setelah gate usia.
  3. **Cerpen** — karya peserta; SD, SMP, SMA sederajat.
  4. **Jurnalistik** — karya peserta setelah kurasi.
  5. **Visual Art** — lukisan, gambar cerita, ilustrasi.
  6. **Gambar Mewarnai** — karya visual peserta.
  7. **Komik** — karya visual peserta.
  8. **Poster** — karya visual peserta.
  9. **Prestasi** — berita prestasi anak dikelola redaksi dengan izin publikasi.
  10. **Info Lomba** — informasi lomba anak diverifikasi dan dikelola redaksi.
- **Rubrik video fase berikutnya:** Pembacaan Puisi, Pidato, Solo Vokal, Gitar Akustik, dan Monolog. Video belum aktif; perlu SOP hak cipta, persetujuan, moderasi, keamanan media, dan kapasitas penyimpanan.
- **Tantangan Tema** (opsional untuk fase berikutnya): tema budaya seperti "Alat Musik Tradisional", "Cerita Rakyat Nenek", "Motif Tenun". Tidak menambah poin dalam formula dasar ini.
- **Ruang Belajar**: edukasi literasi digital & keamanan (kewajiban PP TUNAS Pasal 12) — mis. "cara memberi pujian yang membangun", "apa itu data pribadi", "cara melapor".

### 3.6 Ketentuan pengiriman puisi dan cerpen (rancangan; belum aktif)

**Puisi**

- Terbuka untuk peserta didik TK/PAUD, SD, SMP, dan SMA sederajat—hanya setelah persyaratan akses kelompok usia terkait disetujui.
- Minimal **3 judul puisi** per satu unggahan karya.
- Tema bebas; karya harus orisinal, bukan hasil AI, plagiasi, atau karya orang lain.
- Setiap unggahan menyertakan thumbnail/ilustrasi karya yang dibuat sendiri, bukan diambil dari internet.
- Frekuensi Puisi: target **setidaknya satu karya baru setiap 2 hari**. Ini dicatat sebagai target, bukan kewajiban teknis/rate limit pada demo tanpa unggah.

**Cerpen**

- Terbuka untuk peserta didik SD, SMP, dan SMA sederajat.
- **1 judul** per unggahan; tema dan panjang cerpen bebas sesuai arahan terbaru. Jika karakter dihitung, **spasi tidak dihitung**. Demo tidak menerapkan batas karakter; detail penghitung baru relevan bila batas ditetapkan kelak.
- Tema bebas; karya harus orisinal, bukan hasil AI, plagiasi, atau karya orang lain.
- Setiap unggahan menyertakan thumbnail/ilustrasi yang dibuat sendiri, bukan diambil dari internet.
- Frekuensi Cerpen: target **setidaknya satu karya baru setiap 2 hari**, dicatat sebagai target saja dan belum diberlakukan otomatis.

**Identitas, akun, dan hak cipta**

- Anda meminta nama lengkap, nama sekolah, serta akun tetap menggunakan nomor HP atau alamat email yang sama untuk tiap unggahan. Anda juga meminta daftar peserta publik seperti leaderboard. Demo hanya menampilkan **alias dan angka fiktif**; demo tidak meminta/menyimpan data nyata, dan tidak menampilkan nama, sekolah, atau kontak pelajar. Pendaftaran umum untuk anak serta publikasi identitas/leaderboard peserta nyata tetap tidak aktif sampai dasar hukum, persetujuan wali/siswa, minimisasi data, keamanan, dan moderasi siap.
- Sebelum pilot, tinjau dasar pemrosesan dan persetujuan wali. Usulan minimisasi: verifikasi identitas sekali secara privat melalui pendamping/wali, akun/kontak wali yang sesuai usia, gunakan alias di galeri, dan jangan mengulang nama lengkap/sekolah pada setiap karya kecuali kebutuhan dan dasar hukumnya jelas. Jangan meminta kontak pribadi anak di demo.
- Permintaan agar redaksi "tidak bertanggung jawab" atas dugaan plagiasi tidak dimasukkan sebagai pelepasan tanggung jawab menyeluruh. Syarat hak cipta, pernyataan orisinalitas, kanal pengaduan, pemeriksaan, dan takedown perlu dirumuskan bersama penasihat hukum; pernyataan peserta tidak menghapus kewajiban hukum.
- Aturan pengiriman untuk Jurnalistik, Visual Art, Gambar Mewarnai, Komik, Poster, serta seluruh rubrik video masih perlu disusun. Demo tidak menerima unggahan apa pun.
---

## 4. Sistem poin revisi

### 4.1 Prinsip

1. **Terverifikasi** — hanya peristiwa yang dapat dibuktikan dan lolos moderasi yang dihitung.
2. **Dibatasi (capped)** — karya dibatasi 3 per bulan; poin interaksi juga dibatasi. Nilai cap interaksi berikut adalah usulan teknis, belum keputusan final.
3. **Tercatat (ledger)** — setiap poin memiliki jejak waktu, sumber, dan keputusan; koreksi harus tercatat.
4. **Berperiode** — usulan periode poin 3 bulan; dashboard menampilkan rincian sumber dan periode agar progres dapat dipahami.
5. **Tidak bergantung pada popularitas** — penilaian hadiah dilakukan juri; poin like/komentar tidak menentukan pemenang.
6. **Mendukung motivasi intrinsik** — poin adalah umpan balik pribadi, bukan tujuan utama atau syarat otomatis memenangkan hadiah.

### 4.2 Formula poin dasar

| Sumber | Poin | Batas kerja awal | Syarat |
|---|---|---|---|
| Karya disetujui kurator | **+10** | Maks. **3 karya/siswa/bulan** | Orisinal, lolos moderasi dan persetujuan publikasi |
| Like valid yang diterima | **0,1** (10 like = 1 poin) | Usulan: maks. 3 poin/karya/bulan; like + komentar bersama maks. 30 poin/season 3 bulan | Satu like/akun/karya; bukan karya sendiri; akun terverifikasi |
| Komentar bermakna yang diterima | **0,2** (10 komentar = 2 poin) | Usulan: maks. 4 poin/karya/bulan; berbagi cap interaksi 30 poin/season di atas | Lolos moderasi; usulan awal ≥8 kata dan satu komentar terhitung/akun/karya |
| **Share** | **0** | — | Tidak masuk formula dan tidak membuka poin |

**Status keputusan:** nilai poin karya, rasio like/komentar, batas 3 karya/bulan, dan share tanpa poin adalah dasar yang sudah Anda setujui. Angka cap interaksi serta definisi operasional "komentar bermakna" (termasuk batas kata) masih **usulan** dan harus dikonfirmasi sebelum backend dibuat. Jika dipakai, cap 30 poin/season adalah gabungan like + komentar, bukan 30 untuk masing-masing.

**Aturan tambahan yang diusulkan:**

- Maksimum 30 poin interaksi (like + komentar) per season 3 bulan. Cap per karya/bulan berlaku lebih dahulu; poin lebihnya tidak dihitung.
- Like/komentar untuk karya yang diunggah lewat Mode Kelas tidak dihitung, hanya jika jalur Mode Kelas kelak mendapat persetujuan hukum.
- Pada implementasi nyata, semua poin harus dihitung di server; angka kiriman browser tidak dipercaya. Demo saat ini tidak memiliki server poin atau penyimpanan.

**Mengapa share tidak berpoin?** Share tidak dapat diverifikasi secara andal, mudah dimanipulasi, dan mendorong anak menyebarkan karya ke ruang publik yang tidak terkendali. Tombol "Salin tautan" kelak dapat tersedia tanpa poin; tim kurator dapat mengelola publikasi resmi dengan izin terpisah.
### 4.3 Simulasi

**Alya, satu season contoh (3 bulan):**

| Sumber | Jumlah | Poin |
|---|---:|---:|
| Karya disetujui | 9 (maks. 3/bulan) | 90 |
| Like valid diterima | 50 | 5 |
| Komentar bermakna lolos moderasi | 50 | 10 |
| **Total** | | **105** — melewati milestone 100 yang masih berupa usulan |

**Budi, tanpa interaksi sosial:**

| Sumber | Jumlah | Poin |
|---|---:|---:|
| Karya disetujui | 9 | 90 |
| Like/komentar | 0 | 0 |
| **Total** | | **90** — tetap dapat menang penghargaan bulanan; 100 bukan syarat nominasi |

**Citra, mencoba memanipulasi:**

| Sumber | Jumlah | Poin |
|---|---:|---:|
| Mengirim 15 karya (5/bulan) | Maks. 9 karya selama 3 bulan yang dihitung | 90 |
| Like dari akun sendiri | 200, tidak valid | 0 |
| Komentar duplikat/tidak bermakna | 50, tidak lolos moderasi | 0 |
| **Total** | | **90** — progres tetap tercatat; poin tidak menentukan hadiah |

### 4.4 Penghargaan bulanan dan metrik retensi

Sesuai keputusan Anda, **3 karya terbaik setiap bulan menerima reward**. Pemilihan dilakukan juri dengan rubrik dan penilaian buta (tanpa nama, sekolah, atau jumlah like):

| Kriteria | Bobot |
|---|---|
| Orisinalitas & ide | 30% |
| Ekspresi / kejujuran karya | 25% |
| Teknik & ketekunan | 20% |
| Perkembangan (dibanding karya sebelumnya) | 15% |
| Keterkaitan dengan budaya | 10% |

**Metrik retensi (sesuai arahan Anda):** komponennya **tayangan, like, dan komentar**. Hubungannya dengan poin maupun hadiah belum ditetapkan; jangan masukkan ke formula poin dasar atau seleksi pemenang sebelum ada keputusan. Bobot, periode, definisi tayangan valid/unik, dan interaksi yang masuk hitungan juga masih perlu ditetapkan. Jika kelak dicatat, utamakan agregat per karya; jangan tampilkan daftar siapa yang melihat atau melacak durasi/waktu layar anak.

**Poin dan hadiah tetap terpisah:** 100 poin hanya usulan milestone pribadi untuk contoh season; arti periode dan status milestone belum diputuskan. Poin bukan syarat nominasi—juri menilai setiap karya yang memenuhi aturan.

**Pelaksanaan:**

1. Pada akhir bulan, periode penilaian karya ditutup; juri memilih tiga karya terbaik. Jika metrik retensi kelak diaktifkan, interaksi mencurigakan ditahan untuk pemeriksaan dan metrik tersebut tidak memengaruhi poin atau hadiah sebelum ada keputusan serta aturan yang disahkan. Jika periode poin season disahkan, ledger tetap berjalan dan rincian bulanannya direkonsiliasi.
2. Kurator memastikan karya lolos moderasi dan izin publikasinya.
3. Juri memilih 3 karya terbaik per bulan. Untuk menghindari satu siswa mendominasi semua posisi, rekomendasi sementara: maksimum satu karya pemenang per siswa per bulan; mohon konfirmasi.
4. Reward sesuai pilihan Anda: uang tunai, alat tulis, atau alat lukis. Karena sponsor belum ada, tampilkan hadiah sebagai **rencana/tergantung sponsor**, bukan janji yang sudah tersedia. Untuk penerima di bawah 18 tahun, penyerahan/pengelolaan hadiah melibatkan wali dan dicatat.
5. Katalog bulanan dapat menampilkan karya dengan alias; nama, wajah, sekolah, atau promosi eksternal memerlukan izin publikasi yang sesuai.

**Jalur afirmatif:** guru dapat mengajukan karya siswa yang terkendala akses perangkat/internet agar tidak terhalang oleh jumlah interaksi atau poin.

### 4.5 Anti-manipulasi

Guardrail di bawah adalah rancangan awal untuk ditinjau; interval/rate limit bukan aturan pengguna yang sudah disahkan dan perlu uji keamanan, privasi, aksesibilitas, serta fairness sebelum diterapkan.

| Aturan | Penjelasan |
|---|---|
| Satu akun per siswa | Verifikasi lewat kode acak sekolah; persetujuan orang tua/wali tetap wajib. Bantuan atau verifikasi guru tidak menggantikannya. Jangan kumpulkan NISN. Bila deduplikasi identitas benar-benar wajib, gunakan HMAC berkunci di server lalu hapus sumbernya setelah pengecekan |
| Hanya akun terverifikasi yang dihitung | Akun harus aktif ≥7 hari dan memiliki persetujuan orang tua |
| Tidak ada interaksi dengan karya sendiri | Like/komentar sendiri tidak dihitung |
| Satu like/komentar per akun per karya | Komentar tambahan tidak menambah poin |
| Tayangan untuk metrik retensi | Usulan: hitung agregat tayangan valid per karya; jangan simpan daftar penonton/durasi. Definisi unik, bot, dan jeda hitung wajib diuji sebelum aktif |
| Deteksi lingkaran saling-berinteraksi | Jika dua akun saling berinteraksi >10×/bulan secara eksklusif, interaksi tersebut ditahan untuk review |
| Batas kecepatan | Maks. 30 like/jam, 5 komentar/hari per akun |
| Deteksi komentar duplikat | Komentar dengan kemiripan teks tinggi tidak dihitung |
| Buku poin append-only | Setiap perubahan memiliki alasan; pembatalan poin karena kecurangan tercatat |
| Sanksi edukatif | Teguran privat + pembatalan poin + pemberitahuan orang tua/guru; bukan mempermalukan di depan umum |

> Catatan: IP address **tidak** bisa dijadikan pemblokir keras karena banyak siswa berbagi Wi-Fi sekolah. Gunakan sebagai sinyal lunak untuk review.

### 4.6 Apresiasi non-poin (yang justru paling memotivasi)

- **Umpan balik kurator tertulis** untuk setiap karya yang disetujui (1–2 kalimat spesifik). Riset menunjukkan pujian verbal lebih efektif daripada hadiah materiil.
- **Lencana**: "Rajin Berkarya" (3 karya/bulan), "Penjelajah Budaya" (karya di ≥3 kategori), "Teman Apresiatif" (memberi 10 komentar bermakna), "Pemberani Revisi", "Pilihan Kurator".
- **Level** (dari poin seumur hidup): Benih → Tunas → Pucuk → Bestari.
- **Pameran season** dan buku katalog digital.
- **Sertifikat** yang dapat diverifikasi (QR/tautan) — berguna untuk portofolio siswa.

---

## 5. Keamanan, privasi, dan kepatuhan

### 5.1 Model ancaman & kontrol

| Ancaman | Kontrol wajib |
|---|---|
| Konten berbahaya (pornografi, kekerasan, CSAM) | Moderasi pra-tayang; triase model NSFW (Falconsai) + review manusia; pencocokan hash CSAM hanya melalui alur yang sah/mitra berwenang; protokol karantina & pelaporan; tombol lapor di setiap karya/komentar |
| Perundungan lewat komentar | Komentar dimoderasi sebelum tayang; filter kata; prompts "pujian membangun"; orang tua dapat mematikan fitur komentar; blokir pengguna |
| Grooming oleh orang dewasa | **Tanpa DM, tanpa follow, tanpa direktori pengguna**; hanya siswa terverifikasi yang bisa komentar; tautan luar dilarang di komentar |
| Kebocoran data anak | Minimalisasi data; alias publik; tidak menampilkan nama/sekolah/telepon; EXIF & GPS dihapus; cek wajah, seragam, logo sekolah, alamat pada karya; storage privat; tanpa API publik massal; `noindex` untuk seluruh profil/karya siswa secara baku |
| Akun palsu / bot | Verifikasi sekolah; ALTCHA self-hosted; rate limiting; deteksi anomali |
| Pengambilalihan akun | Hash password Argon2id; pemeriksaan kekuatan (zxcvbn) + daftar kata sandi lemah lokal; passkey opsional; **2FA wajib untuk admin/kurator/guru**; sesi pendek dengan refresh token; daftar perangkat & "keluarkan semua sesi" |
| Upload berbahaya | Validasi magic bytes; decode & re-encode (Sharp) untuk membuang metadata; tolak SVG/HTML/PDF; batas ukuran & dimensi; nama file acak; pindai virus (ClamAV); perceptual hash untuk duplikat |
| XSS / injeksi | Validasi skema (Zod); query terparameter; output encoding; CSP ketat tanpa `unsafe-inline`; HSTS; `X-Content-Type-Options`; `Referrer-Policy`; `Permissions-Policy` (kamera, mikrofon, geolokasi mati) |
| Akses tidak sah (IDOR) | PostgreSQL RLS di semua tabel yang terekspos; `with check` pada insert/update; tanpa policy permisif pada data privat; kredensial database hanya di server (jika memakai Supabase, `service_role` tidak pernah masuk browser); uji pgTAP di CI |
| Serangan supply chain | Lockfile; Dependabot; CodeQL; gitleaks; pembaruan rutin; dependensi minimal |
| Penyalahgunaan oleh admin | Peran terpisah (kurator ≠ admin); audit log append-only; 2FA; tanpa unduh massal karya |
| DDoS / penyalahgunaan API | WAF open source (mis. Coraza, setelah uji integrasi) + rate limit per IP/akun + kuota upload. Serangan volumetrik perlu mitigasi di jaringan penyedia hosting/ISP; aplikasi self-hosted saja tidak cukup |
| Kehilangan data | Backup harian terenkripsi ke penyimpanan terpisah (free tier Supabase tidak punya backup otomatis); uji restore berkala |

### 5.2 Privasi secara baku (privacy by default)

- **Data yang dikumpulkan seminimal mungkin:** alias publik; kelompok usia hanya untuk pemeriksaan kelayakan; sekolah/kontak orang tua hanya jika benar-benar diperlukan untuk verifikasi dan persetujuan. Tidak ada alamat rumah, nomor telepon anak, geolokasi presisi, biometrik, atau data kesehatan.
- Nama asli dan sekolah tidak ditampilkan publik. Jika verifikasi satu akun per siswa dibutuhkan, utamakan kode acak yang dikeluarkan sekolah; jangan mengumpulkan NISN. Bila identifier perlu dicocokkan, lakukan dengan HMAC berkunci di server dan hapus sumbernya setelah verifikasi—hash biasa tidak cukup untuk melindungi nomor yang mudah ditebak.
- Izin publikasi karya adalah tujuan pemrosesan yang terpisah: minta persetujuan orang tua/wali dan persetujuan anak sesuai usia; default alias, tanpa wajah/nama sekolah/lokasi. Persetujuan mengunggah ke ruang privat tidak otomatis berarti setuju untuk galeri publik atau media sosial.
- **Tanpa pelacak pihak ketiga, tanpa iklan, tanpa profiling.** Analytics hanya self-hosted dan diminimalkan.
- **Retensi (target kebijakan awal, finalisasi setelah review hukum):** setelah akun dihapus, data operasional dihapus maksimal 30 hari; catatan persetujuan hanya disimpan selama diwajibkan hukum.
- **Hak subjek data:** akses, koreksi, hapus, tarik persetujuan — dengan tombol yang mudah dijangkau anak dan orang tua.
- **Kebijakan privasi versi anak:** ringkas, bergambar, bahasa sederhana.

### 5.3 Daftar kepatuhan (wajib sebelum akses anak dibuka)

| Kewajiban | Dasar | Bukti yang disiapkan |
|---|---|---|
| Tanda Daftar PSE | PP 71/2019 Pasal 6 | Bukti daftar OSS |
| Penilaian mandiri risiko + laporan ke Komdigi | PP 17/2025 Pasal 5; Permen 9/2026 Pasal 21 | Dokumen penilaian + bukti mitigasi + narahubung; tenggat transisi 3 bulan (perkiraan 6 Jun 2026) sudah lewat, konfirmasi status/kewajiban PSE baru |
| Persetujuan orang tua/wali | PP 17/2025 Pasal 9; UU PDP Pasal 25 | Log persetujuan per tujuan: akun/pemrosesan, publikasi galeri, dan promosi eksternal secara terpisah; aturan usia ditinjau penasihat hukum |
| DPIA | PP 17/2025 Pasal 7; UU PDP | Dokumen DPIA |
| DPO | PP 17/2025 Pasal 7 | Surat penunjukkan |
| Kontrol orang tua | Permen 9/2026 Pasal 29 ayat 1 | Fitur + dokumentasi |
| Verifikasi usia | PP 17/2025 Pasal 22; Permen 9/2026 Pasal 7 | Mekanisme minimal lewat sekolah; simpan hasil/kelompok usia, bukan salinan dokumen identitas bila tidak wajib |
| Mekanisme pelaporan | PP 17/2025 Pasal 23 | Tombol lapor + SOP |
| Privasi tinggi secara baku; tanpa dark pattern/geolokasi presisi/profiling | PP 17/2025 Pasal 7, 10 | Audit konfigurasi |
| Informasi batas usia & kebijakan dalam bahasa anak | PP 17/2025 Pasal 11, 20 | Halaman info |
| Edukasi ekosistem digital | PP 17/2025 Pasal 12 | Modul Ruang Belajar |
| Takedown 4 jam/24 jam | Permenkominfo 5/2020; SAMAN | SOP + jadwal siaga |
| Notifikasi pelanggaran data 3×24 jam | UU PDP Pasal 46 | SOP insiden |
| Hak cipta & lisensi | UU Hak Cipta | Syarat & ketentuan |

### 5.4 SOP insiden (ringkas)

- **Konten terlarang/permintaan takedown:** terima notifikasi → verifikasi → nonaktifkan dalam ≤4 jam (mendesak) / ≤24 jam → dokumentasikan.
- **Dugaan CSAM:** karantina (jangan diunduh ulang/disebarkan) → laporkan ke aparat penegak hukum & Komdigi → simpan bukti sesuai ketentuan → beri tahu DPO.
- **Perundungan:** nonaktifkan konten → beri tahu guru & orang tua → rujuk ke TPPK sekolah bila perlu.
- **Pelanggaran data:** identifikasi → mitigasi → notifikasi 3×24 jam → evaluasi.
- **Kecurangan poin:** tahan poin → investigasi → putuskan → catat di buku poin.

---

## 6. Arsitektur & stack

### 6.1 Rencana stack & batas deployment

> **Status deployment:** project khusus Supabase untuk Bestari Kids aktif dengan auth email, profil, kiriman privat, RLS, view galeri publik minimisasi data, dan fungsi bootstrap admin awal. Commit `63f16d5` pada cabang `arena/2f6357bf-bestari-kids` lulus lint/build lokal dan preview Vercel `dpl_6saEBY2rGRBajaqwYkmCApMqWdXT` berstatus **READY** di [alamat preview cabang](https://bestari-kids-git-arena-2f-ea846b-markonahlegends-2875s-projects.vercel.app). Vercel tetap SSO-protected; deploy production [bestari-kids.vercel.app](https://bestari-kids.vercel.app) masih kode lama.

Pilot ini hanya untuk tester dewasa dan konten fiktif. Pendaftaran membutuhkan konfirmasi email; SMTP kustom belum dikonfigurasi/diuji. Email allowlist admin awal belum disetel, sehingga promosi admin belum bisa dilakukan. Unggah dan komentar belum aktif. Kuota dan ketentuan Vercel Hobby/Supabase Free tetap berlaku; layanan gratis bukan unlimited atau sepenuhnya OSS. Akses tanpa SSO dan pilot siswa memerlukan keputusan serta gate keselamatan, hukum, operator, moderasi, dan biaya.

**Batas keselamatan jika demo dipublikasikan:**

- Pilot live memakai akun email sungguhan, profil alias, dan kiriman teks yang disimpan di Supabase; Vercel tetap SSO-protected. Gunakan tester dewasa dan konten fiktif saja. Jangan masukkan data pribadi atau karya siswa. Poin pada homepage tetap mockup.
- Anak di bawah 16 tahun tidak diikutkan sebagai pengguna nyata sebelum penilaian hukum, kewajiban PSE, persetujuan, moderasi, dan klasifikasi risiko diselesaikan. Live preview tidak sama dengan izin mengoperasikan layanan untuk anak.
- Data pilot memakai project Supabase khusus Bestari Kids; proyek lain tetap tidak terkait dan tidak disentuh. API browser hanya memakai URL dan publishable key; service-role key tidak ada di repo/Vercel. RLS membatasi kiriman pengguna dan admin; endpoint publik hanya memberi data terkurasi.
- Gunakan Vercel Hobby hanya selama sesuai syarat penggunaan non-komersialnya; cek ulang kuota Supabase/Vercel sebelum pilot nyata.

Untuk tahap setelah sponsor/infrastruktur tersedia, komponen di bawah menjaga opsi migrasi dan pengembangan OSS.

### 6.2 Jalur OSS/self-host untuk migrasi

**Pilihan jangka panjang — perangkat lunak gratis dan open source, di-self-host:**

| Kebutuhan | Pilihan | Lisensi (cek versi/dependensi saat implementasi) | Catatan kapasitas |
|---|---|---|---|
| Web + API | Next.js, TypeScript, Tailwind CSS, shadcn/ui | MIT / lisensi komponen masing-masing | Berjalan di server milik sekolah/yayasan/sponsor |
| Basis data | PostgreSQL | PostgreSQL License | Batas ditentukan CPU, RAM, disk, dan backup |
| Autentikasi | Keycloak | Apache-2.0 | Self-host; 2FA untuk staf |
| Berkas karya | MinIO Community | AGPLv3 | Object storage pada disk yang dikelola sendiri; lisensi dan syarat distribusi perlu ditinjau |
| Reverse proxy/TLS | Caddy | Apache-2.0 | Sertifikat Let's Encrypt gratis tetapi merupakan layanan CA eksternal; domain dan koneksi tetap perlu disediakan |
| WAF aplikasi | Coraza WAF (opsional, setelah uji integrasi) | Apache-2.0 | Membantu aturan aplikasi; bukan pengganti mitigasi DDoS di jaringan penyedia |
| Notifikasi persetujuan | Kode sekali pakai via kanal sekolah/in-app; email hanya jika relay disediakan | Komponen aplikasi OSS | Hindari ketergantungan pada layanan email/SMS proprietary di MVP |
| Gambar | Sharp | Apache-2.0 | Re-encode, kompresi, buang metadata |
| Moderasi gambar | Model NSFW ONNX yang dipilih setelah audit (Falconsai sebagai kandidat) | Kode, model, dan berat harus masing-masing berlisensi OSS yang sesuai | Hanya triase; bukan deteksi CSAM |
| Moderasi teks | Leksikon + model yang lisensinya telah diaudit | Bervariasi | Keputusan akhir manusia; hindari memakai dataset berlisensi nonkomersial tanpa izin yang sesuai |
| Antivirus | ClamAV | GPL-2.0 | Pindai file sebelum proses/tayang |
| Anti-bot | ALTCHA self-hosted + rate limiting | MIT (verifikasi lisensi komponen server saat pemilihan versi) | Tidak mengirim data ke layanan CAPTCHA pihak ketiga |
| Analitik | Umami self-hosted | MIT | Tanpa pelacak pihak ketiga |
| CI/CD dan repo (opsional) | Forgejo + Woodpecker CI self-hosted | GPL-3.0 / Apache-2.0 | Bisa juga menjalankan tes lokal; perlu kapasitas server |
| Uji keamanan | OWASP ZAP + pgTAP + gitleaks | Apache-2.0 / PostgreSQL / MIT | Gunakan di lingkungan uji; hasil perlu ditinjau manusia |
| Desain | Penpot self-hosted | MPL-2.0 | Figma tidak dipakai pada jalur strict-OSS |
| Font | Plus Jakarta Sans + Fraunces | SIL OFL 1.1 | Bebas digunakan/dibundel sesuai syarat OFL |

**Prasyarat infrastruktur:** perangkat lunak ini tidak membutuhkan lisensi berbayar, tetapi layanan publik memerlukan server, listrik, koneksi stabil, domain/subdomain, backup, dan pengelola. Agar biaya tunai mendekati Rp0, server dan koneksi harus sudah dimiliki atau disponsori sekolah/yayasan. Self-host menghindari kuota vendor, **bukan** kapasitas tanpa batas: disk, trafik, RAM, dan waktu moderasi tetap terbatas. Untuk situs publik HTTPS, layanan CA seperti Let's Encrypt juga menjadi dependensi eksternal; jika "semua tools" dimaknai termasuk seluruh layanan jaringan, syarat itu perlu diperjelas.

**Status stack saat ini:** GitHub branch aktif memuat autentikasi dan dashboard yang terhubung ke Supabase pilot khusus; Vercel Hobby tetap privat/protected (SSO) dan auto-deploy Git nonaktif, sehingga branch perlu dideploy manual. URL/publishable key Supabase sudah ada di env Vercel; service-role key tetap rahasia server-side. Custom SMTP belum diatur; email admin awal masih menunggu allowlist pemilik proyek. Kuota dan ketentuan tetap berlaku; jangan mengumpulkan data anak pada pilot ini.

### 6.3 Kapasitas & prakiraan biaya

| Skenario | Perangkat lunak | Infrastruktur | Biaya tunai |
|---|---|---|---|
| Pilot pada server sekolah/yayasan yang sudah ada | OSS self-hosted; tanpa batas kuota vendor | Maks. 300 siswa sebagai target uji awal; kapasitas nyata harus diuji pada perangkat | Dapat mendekati Rp0 bila server, domain, listrik, dan koneksi disediakan/donasi |
| Pilot tanpa server sendiri | Free tier terkelola | Kuota ketat; layanan tidak semuanya OSS dan tidak unlimited | Dapat tetap Rp0 hanya selama syarat/kuota terpenuhi; tidak dijamin dan bukan solusi jangka panjang |
| Tumbuh | OSS self-hosted pada server yang ditingkatkan | 1.000–5.000 siswa hanya sasaran perencanaan, bukan jaminan kapasitas | Perlu sponsor/anggaran untuk server, backup, domain, dan konektivitas |
| Skala nasional | OSS self-hosted terdistribusi | 10.000+ siswa perlu load test, operasi, keamanan, dan tim moderasi | Anggaran ditentukan hasil uji dan penawaran infrastruktur; jangan mengunci angka sebelum desain teknis |

**Biaya sesungguhnya bukan server, melainkan moderasi.** 3.000 karya/bulan ≈ 100 jam review. Siapkan tim kurator (relawan guru + kurator inti) sejak awal.

### 6.4 Strategi media

- Kompresi di perangkat (sebelum unggah) + re-encode di server: WebP, sisi terpanjang 1.600 px, target ≤250 KB; thumbnail 400 px ≤50 KB.
- Video: maks. 60 detik, 720p, ≤15 MB (fase 2).
- Batasi 3 karya/bulan/siswa — juga membatasi beban storage dan moderasi.
- Arsip karya season lama ke penyimpanan dingin; simpan hanya thumbnail + metadata untuk tampilan publik.

### 6.5 Model data inti (ringkas)

`schools` · `classes` · `profiles` · `consents` · `works` · `work_media` · `appreciations` · `comments` · `point_ledger` · `seasons` · `nominations` · `awards` · `reports` · `audit_logs`

**Aturan RLS utama:**

- Siswa hanya dapat membuat/mengubah/menghapus karya miliknya selama berstatus *draf* atau *perlu revisi*; untuk karya *tayang*, siswa dapat memicu alur tarik/sembunyikan melalui server.
- Karya berstatus *tayang* hanya dapat diedit langsung oleh kurator/admin; revisi dari siswa masuk antrean moderasi ulang.
- Like/komentar hanya dapat dibuat oleh akun terverifikasi; `user_id` diambil dari sesi, bukan dari input.
- `point_ledger` hanya dapat ditulis oleh proses server (service role); pengguna hanya boleh membaca.
- Semua tabel memiliki uji pgTAP (izinkan/tolak untuk anon & authenticated).

---

## 7. Desain UI/UX

### 7.1 Arah seni: "Ruang Pamer"

Bayangkan **galeri seni anak di rumah tua yang hangat**: kertas krem, cahaya lembut, karya ditampilkan berbingkai, tanpa hiruk-pikuk. Profesional tetapi tidak kaku; ramah anak tetapi tidak kekanak-kanakan.

**Palet (teruji kontras WCAG AA):**

| Token | Warna | Kontras | Uso |
|---|---|---|---|
| `--paper` | `#FBF7F0` | — | Latar utama |
| `--clay` | `#F1E7D8` | — | Permukaan/kartu |
| `--ink` | `#1F2A44` | 13,35:1 di atas paper | Teks utama |
| `--muted` | `#55607A` | 5,89:1 | Teks sekunder |
| `--terracotta` | `#A63D28` | 6,33:1 (teks putih) | Tombol utama |
| `--turmeric` | `#E3A72F` | 6,68:1 (teks ink) | Aksen, lencana |
| `--leaf` | `#2F6B4A` | 6,32:1 (teks putih) | Sukses |
| `--sky` | `#2F6690` | 6,13:1 (teks putih) | Informasi |
| `--danger` | `#B3261E` | 6,54:1 (teks putih) | Bahaya/lapor |

**Tipografi:** Plus Jakarta Sans (body/UI, karya desainer Indonesia) + Fraunces (judul, serif hangat). Ukuran dasar 16 px; skala 1,25×.

**Ornamen:** pola geometris orisinal yang terinspirasi tekstil Nusantara — **bukan** motif sakral atau "batik larangan". Konsultasikan dengan ahli budaya sebelum memakai motif tertentu.

**Gerak:** transisi lembut 150–250 ms; rayaan kecil saat karya disetujui; hormati `prefers-reduced-motion`.

### 7.2 Prinsip UX

1. **Kepentingan terbaik anak** di atas segalanya.
2. **Aman secara baku** — pengaturan paling aman adalah bawaan; anak tidak perlu mengubah apa pun.
3. **Bahasa sesuai usia** — tingkat keterbacaan untuk usia 3–5, 6–9, 10–12, 13–15, dan 16–17; akses anak usia dini tetap menunggu gate khusus.
4. **Apresiasi yang membangun** — prompts komentar: "Apa yang paling kamu sukai dari karyanya?" dan "Apa yang ingin kamu tanyakan?"
5. **Transparan** — anak tahu kapan orang tua memantau; poin bisa ditelusuri asalnya.
6. **Inklusif** — dapat dipakai dengan keyboard, pembaca layar, dan koneksi lambat.

### 7.3 Sistem desain (ringkas)

- **Grid:** sistem 12 kolom yang mengalir; satu kolom untuk konten utama di ponsel, dua kolom pada tablet, dan hingga empat kartu pada desktop; jarak dasar 8 px.
- **Komponen inti:** Kartu Karya, Bingkai Karya, Tombol Apresiasi, Pemilih Kategori, Wizard Unggah, Lencana, Meteran Poin, Riwayat Poin, Panel Review, Tombol Lapor, Dialog Persetujuan Orang Tua.
- **State wajib:** kosong, memuat, error, sukses, offline — semuanya dirancang, bukan improvised.

### 7.4 Responsivitas

| Perangkat | Layout | Catatan |
|---|---|---|
| Mobile (360–767 px) | Konten utama 1 kolom; navigasi ringkas; tombol/tap target ≥44 px | Kompresi gambar sebelum unggah; hemat kuota |
| Tablet (768–1023 px) | 2 kolom bila muat; kontrol ramah sentuhan | Mode kelas hanya setelah legal/policy gate |
| Desktop (≥1024 px) | 3–4 kartu; sidebar bila diperlukan | Panel kurator: pintasan keyboard, aksi massal |

- **PWA:** bisa dipasang, draf tersimpan offline, unggah dilanjutkan saat online.
- **Hemat kuota:** `srcset` + AVIF/WebP, lazy loading, "mode hemat data" (thumbnail saja).

### 7.5 Aksesibilitas (target WCAG 2.2 AA)

- Setiap karya **wajib** memiliki teks alternatif (sekaligus melatih kemampuan deskripsi).
- Video/audio: teks tertutup (caption).
- Fokus terlihat jelas; urutan tab logis; semua fungsi bisa lewat keyboard.
- Kontras minimal 4,5:1; mendukung pembesaran teks 200%.
- Tanpa kedipan; animasi bisa dimatikan.

### 7.6 Layar kunci (wireframe teks)

**Beranda (publik):**

```
[Logo Bestari Kids]            [Masuk] [Daftar]
─────────────────────────────────────────────
  3 Karya Terpilih Bulan Ini
  ┌───────┐ ┌───────┐ ┌───────┐
  │ karya │ │ karya │ │ karya │
  └───────┘ └───────┘ └───────┘
  Seniman 024   Seniman 031   Seniman 045
  alias         alias         alias

  [Jelajahi Galeri]   [Tentang]   [Ruang Belajar]
```

**Dashboard siswa:**

```
┌─────────────────────────────────────────────┐
│ Halo, Seniman #024     Poin season: 65/100│
│ Milestone 100: usulan [Lihat riwayat poin]│
├─────────────────────────────────────────────┤
│ Karya saya                                  │
│ ┌─────┐ ┌─────┐ ┌─────┐                     │
│ │Tayang│ │Revisi│ │Draf │   [+ Kirim karya] │
│ └─────┘ └─────┘ └─────┘                     │
│ Umpan balik kurator: "Garismu makin tegas…" │
├─────────────────────────────────────────────┤
│ Lencana: [Rajin Berkarya] [Teman Apresiatif]│
└─────────────────────────────────────────────┘
```

**Panel kurator:** antrean (karya, umur, kategori, tanda otomatis) → panel detail (gambar besar, cerita, teks alt, cek orisinalitas) → tombol: *Setujui* / *Minta revisi* / *Tolak* + kolom umpan balik (wajib diisi).

---

## 8. Peta jalan & metrik

| Fase | Durasi | Deliverable | Gate (syarat lanjut) |
|---|---|---|---|
| **0 — Demo Vercel terbatas** | Selesai | Demo visual data-fiktif; form akun simulasi client-only; belum menyimpan kiriman | Tetap di balik proteksi; data siswa tidak digunakan |
| **1 — Uji fungsional tertutup untuk dewasa** | Sedang disiapkan | Auth email terkonfirmasi, dashboard pengguna, kiriman teks privat, antrean admin, publikasi per-karya melalui Supabase; tanpa unggah media/poin aktif | Konfigurasi email admin, uji email, dan uji alur E2E; Vercel tetap SSO-protected; adult testers dan data fiktif saja |
| **2 — Pilot siswa tertutup** | Belum dimulai; hanya setelah gate formal | Persetujuan wali, verifikasi usia/sekolah, alur unggah/moderasi, ledger poin, pelaporan, audit log, backup; kelompok usia mengikuti clearance resmi | Penilaian mandiri/PSE, DPIA, SOP, pentest, RLS tests, moderator siap; persetujuan tercatat dan keputusan pemilik proyek |
| **3 — Apresiasi bulanan & skala** | 10–12 minggu+ | Juri memilih 3 karya terbaik tiap bulan; bila disetujui, metrik tayangan/like/komentar; hadiah sponsor bila tersedia; PWA dan kemitraan | Aturan metrik dan pengaruhnya (jika ada) diputuskan tanpa waktu layar atau peringkat publik; kapasitas moderasi dan pendanaan siap |

**Metrik utama:**

- **Utama:** jumlah karya siswa yang disetujui & ditayangkan per bulan.
- **Kualitas:** % karya yang mendapat umpan balik tertulis; % karya yang direvisi.
- **Partisipasi:** karya yang dikirim/disetujui dan umpan balik bermakna; jangan optimalkan waktu layar atau frekuensi login.
- **Keamanan:** jumlah laporan; waktu tanggap; waktu takedown.
- **Motivasi (guardrail):** survei sukarela dan agregat hanya setelah persetujuan serta kesiapan privasi; bila poin mengalahkan kesenangan berkarya, tinjau ulang gamifikasi.

---

## 9. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Komdigi menetapkan risiko tinggi | Akun/akses anak <16 dapat dilarang atau harus dibatasi sesuai ketentuan | Tunda akses langsung anak <16; Mode Kelas hanya setelah tinjauan/konfirmasi hukum tertulis; siapkan pameran luring |
| Beban moderasi melebihi kapasitas | Karya menumpuk, SLA gagal | Batas 3 karya/bulan; pra-review guru; triase otomatis; rekrut kurator |
| Poin dimanipulasi | Program tidak adil | Verifikasi sekolah; cap; deteksi lingkaran; buku poin |
| Motivasi intrinsik turun | Anak berhenti berkarya setelah hadiah habis | Umpan balik kurator; reward non-materiil; survei motivasi |
| Kebocoran data / insiden konten | Sanksi hukum, kehilangan kepercayaan | Kontrol §5; audit; SOP insiden; uji penetrasi |
| Biaya hosting melonjak | Proyek berhenti | Arsitektur portable; rencana migrasi; sponsor |
| Hak cipta / klaim orisinalitas | Sengketa | Pernyataan orisinalitas; pra-review guru; kebijakan AI |
| Ketergantungan pada satu orang | Proyek macet | Dokumentasi; open source; tim kurator |
| Sekolah ragu participate | Adopsi lambat | Selaraskan dengan Profil Lulusan; ringan untuk guru; bukti manfaat |

---

## 10. Keputusan yang sudah disetujui & hal tersisa

### Sudah disetujui pemilik konsep

- Nama dan arah **Bestari Kids**: lanjut.
- Sasaran program: **SD, SMP, SMA/MA, dan mahasiswa**; rubrik puisi juga mencakup **TK/PAUD**. Akses nyata tetap bertahap menurut usia; persetujuan wali wajib dan bantuan guru bukan pengganti.
- Dashboard menampilkan jumlah poin dan riwayat agar siswa melihat progres.
- Poin dasar: karya disetujui +10 (maks. 3/bulan); 10 like valid +1; 10 komentar bermakna yang lolos moderasi +2; interaksi dibatasi dan share tidak berpoin. Views hanya komponen metrik retensi yang terpisah, bukan sumber poin dasar.
- **3 karya terbaik per bulan** menerima penghargaan.
- Hadiah yang diinginkan: **uang tunai, alat tulis, atau alat lukis**; sponsor akan dicari.
- Belum ada sponsor; pilot teknis dewasa memakai free tier GitHub/Vercel dan project Supabase khusus, tunduk pada kuota/ketentuan penyedia.
- Keamanan, arah visual "Ruang Pamer", dan desain responsif disetujui.

### Mohon konfirmasi sebelum aturan dan pilot ditetapkan

1. **Retensi:** komponen tayangan, like, komentar sudah ditetapkan. Apakah metrik ini hanya ditampilkan, menjadi poin, atau menjadi penghargaan terpisah? Bobot, periode, tayangan valid/unik, dan komentar yang masuk hitungan bagaimana? Jangan gunakan nama/daftar penonton; agregat per karya?
2. **Jadwal unggah:** dicatat sebagai target setidaknya satu karya baru setiap 2 hari untuk Puisi dan Cerpen; tidak diberlakukan otomatis pada demo.
3. **Cerpen:** arahan terbaru menyebut tema/panjang bebas dan spasi tidak dihitung. Demo tidak membatasi jumlah karakter; bila maksud “bebas” bukan berarti tanpa batas panjang, perlu ditetapkan batas sebelum validasi teknis.
4. **Identitas & papan publik:** permintaan publikasi leaderboard dicatat, tetapi hanya alias boleh dipertimbangkan setelah penilaian hukum, izin wali/siswa, dan kontrol privasi. Nama lengkap, sekolah, serta nomor/email pelajar tidak akan dipublikasikan atau dikumpulkan lewat demo.
5. **Penghargaan:** apakah 100 poin hanya milestone dashboard (bukan syarat juri)? Bolehkah satu siswa memenangkan lebih dari satu karya dalam sebulan?
6. **Hak cipta & operator:** ketentuan tanggung jawab redaksi perlu kajian hukum. Siapa operator/PSE dan apakah Vercel Hobby sesuai syarat personal non-komersialnya?
7. **Pilot siswa:** belum dibuka. Kode kini mendukung pilot akun dewasa dengan teks fiktif; Vercel tetap SSO-protected. Membuka akses umum maupun akun/karya anak menunggu keputusan terpisah, izin, persetujuan wali, klasifikasi usia, moderator, operator, serta infrastruktur aman.

## 11. Daftar pustaka

**Regulasi**

1. UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi — https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf
2. PP No. 17 Tahun 2025 tentang Tata Kelola Penyelenggaraan Sistem Elektronik dalam Pelindungan Anak — https://peraturan.bpk.go.id/Download/377994/PP%20Nomor%2017%20Tahun%202025.pdf
3. Permen Komdigi No. 9 Tahun 2026 — https://peraturan.bpk.go.id/Details/346040/permenkomdigi-no-9-tahun-2026 · https://pasal.id/peraturan/permen/permenkomdigi-no-9-tahun-2026
4. PP No. 71 Tahun 2019 — https://jdih.komdigi.go.id/produk_hukum/view/id/695/t/peraturan+pemerintah+nomor+71+tahun+2019
5. Permenkominfo No. 5 Tahun 2020 — https://jdih.komdigi.go.id/index.php/produk_hukum/unduh/id/759/t/peraturan+menteri+komunikasi+dan+informatika+nomor+5+tahun+2020
6. SAMAN & tenggat takedown — https://www.tempo.co/politik/begini-proses-takedown-konten-digital-melalui-sistem-saman-komdigi-2093895 · https://katadata.co.id/digital/teknologi/6ae843ba1e307/viral-keputusan-menteri-soal-konten-kena-takedown-4-jam-komdigi-buka-suara
7. Permendikbudristek No. 46 Tahun 2023 (PPKSP) — https://itjen.kemendikdasmen.go.id/web/semua-hal-tentang-pencegahan-dan-penanganan-kekerasan-di-satuan-pendidikan-yang-harus-diketahui-oleh-pendidik-orang-tua-dan-masyarakat/
8. Profil Lulusan 8 dimensi (Permendikdasmen 10 & 13/2025) — https://www.detik.com/edu/sekolah/d-8024208/profil-pelajar-pancasila-kini-ganti-istilah-jadi-profil-lulusan-apa-bedanya · https://www.melintas.id/pendidikan/346373891/jadikan-8-dimensi-profil-lulusan-ukuran-lulusan-sekolah-pendidikan-nasional-masuki-fase-penilaian-karakter
9. FTC COPPA Rule 2025 — https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
10. ICO Age Appropriate Design Code — https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/

**Riset**

11. Deci, Koestner & Ryan (1999), *Psychological Bulletin* 125(6) — https://doi.org/10.1037/0033-2909.125.6.627
12. Sailer & Homner (2020), *Educational Psychology Review* 32 — https://link.springer.com/article/10.1007/s10648-019-09498-w
13. Li dkk. (2024), *JCAL* — https://onlinelibrary.wiley.com/doi/10.1111/jcal.13077
14. Xu dkk. (2024), *ETR&D* — https://link.springer.com/article/10.1007/s11423-023-10337-7
15. Amabile (1982), *PSPB* 8 — https://www.hbs.edu/faculty/Pages/item.aspx?num=7358
16. Amabile (2020), Greater Good — https://greatergood.berkeley.edu/article/ITEM/how_your_work_environment_influences_your_creativity

**Teknis**

17. OWASP Top 10:2025 — https://top10.owasp.org/2025/0x00_2025-Introduction/
18. Supabase Pricing — https://supabase.com/pricing
19. Supabase RLS — https://supabase.com/docs/guides/database/postgres/row-level-security
20. Supabase Storage Access Control — https://supabase.com/docs/guides/storage/security/access-control
21. Vercel Hobby — https://vercel.com/docs/plans/hobby
22. Cloudflare R2 Pricing — https://developers.cloudflare.com/r2/pricing/
23. APJII 2026 — https://inet.detik.com/cyberlife/d-8499661/pengguna-internet-indonesia-tembus-235-juta-penetrasi-81-72 · https://teknologi.bisnis.com/read/20260622/101/1982422/warga-ri-mayoritas-akses-internet-4-6-jam-sehari-penggunaan-wi-fi-meningkat-2026
24. Moderasi gambar open source — https://github.com/arritgashi/nudity-detector
25. Dataset ujaran kebencian Indonesia — https://github.com/okkyibrohim/id-multi-label-hate-speech-and-abusive-language-detection · https://arxiv.org/abs/2503.00417
26. Plus Jakarta Sans — https://github.com/tokotype/PlusJakartaSans
