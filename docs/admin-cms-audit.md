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

## Revision: interactive comic, sponsor logos and article reading layout
- Article detail redesigned with editorial masthead, breadcrumb/byline/read time, section links, text sizing, share/copy (browser API), print, editorial contact note and same-rubric public related reads. Comic reader moved before story notes. Loading/error/unavailable states retained.
- Comic reader offers single/double page, scroll-all, 100–200% zoom, progress, keyboard navigation, horizontal touch swipe with vertical-scroll guard and zoom/pinch guard. Native Fullscreen API with fixed-position mobile fallback; Escape restores body scroll. Canvas returns to top on page navigation.
- Dedicated `sponsor_logos` inventory extends ad slots from 9 to 10. Admin reuses public ad-media upload and HTTPS links; database requires nonempty logo image and logo-only placement. Existing banner defaults unchanged. Public home/article logo rail shows up to 3 real active images with looping animation, pause/resume button, hover/focus pause, grayscale-to-color hover and reduced-motion handling. No actual sponsor logo has been inserted; empty inventory shows partnership invitation, not fictional logos.
- Dashboard brand uses an auto-sized, contained logo on light background within both sidebar widths; no logo edits or cropping. Checked screenshot of narrow CMS sidebar.
- Proposal HTML/PDF regenerated to document logo placement and accessibility behavior.

### Pre-commit checks
- Lint, production build, diff whitespace check PASS.
- Expanded magazine browser suite PASS: previous category/CMS/flipbook regressions plus touch-event swipe (left/right/vertical guard), zoom/swipe guard, double-page last-page boundary, scroll-all, keyboard, fixed fullscreen fallback and Escape/body-scroll cleanup, text size, animated sponsor hover pause/link/pause button/reduced motion, logo bounding boxes and article overflow at 390/768/1440px. Local fixture only; fake sponsor appears in QA browser, never DB.
- Ads/Form browser suite PASS, updated 10-slot assertion, banner draft save and private Form setup / public intake regressions.
- Live DB migration `sponsor_logo_slot` applied. Negative-path transaction PASS: logo without image and non-admin write rejected; constraints read back. Positive real logo upload/save not tested: no existing ad image objects are available; attempted transaction rolled back with that explicit prerequisite error. No QA sponsor saved.
- Limits: touch tests use synthetic Chromium events, not physical iOS/Android; native OS fullscreen/share/clipboard/print behavior remains browser-dependent, with fallback where implemented. No production admin upload or sponsor agreement was fabricated. Full legacy authentication/points regression suite not rerun.

## Sponsor rail correction: four desktop logos and continuous movement
- Reference read: https://swara-bestari.vercel.app/ partner section (editorial heading, partner caption, logo rail and closing note). Style adapted, not sponsor identities/assets copied.
- Root cause of fourth missing logo: public component `.limit(3)`. Removed cap; now fetches active logo inventory in stable 100-row pages. Banner slots retain their three-item cap.
- Four full logo tiles fit desktop container; three tablet/two mobile; two identical groups form the seamless loop. Removed broad section/header hover pause; only logo viewport hover/focus or explicit pause stops motion. Header buttons can resume animation without focus itself pausing the rail.
- Added failed-image name/initial fallback and query loading/error/retry states, so a failed image is not silently removed. Updated admin help and proposal HTML/PDF to distinguish banner cap from logo inventory.
- Before commit/push: lint, production build and two browser suites PASS. Regression fixture has four distinct sponsor records; checks primary group count=4 and all four bounding boxes inside desktop viewport at animation start; checks transform actually changes, hover/pause/reduced motion and sponsor links. Existing article/comic/category/admin/Form tests PASS. Tests use fixtures, not newly inserted live sponsors. Real uploaded sponsor files not independently audited.

## URL-specific social share previews
- Homepage Open Graph/Twitter image is the real uncropped brand logo on a 1200x630 PNG canvas (`/brand/share-logo-v2.png`), not the previous text-only card. Legacy `/share-image` serves the same logo PNG.
- Shared metadata helper supplies canonical and og:url/title/description/image plus Twitter summary_large_image. Explicit metadata for public static pages and ten rubric routes avoids inherited homepage titles/URLs.
- Server article layout loads only anonymous `magazine_articles` public projection (title/excerpt/rubric/cover/pages); article/Komik uses own cover or first comic page, with logo fallback. Legacy public works retain protected image endpoint. Unavailable/draft/malformed URLs get neutral metadata, never private tables, cookies, signed URLs or service key. Fetch is uncached with 5s timeout for publication changes.
- robots.txt permits public page/image crawling while excluding admin/dashboard/auth. Existing global noindex policy remains unchanged; sharing is not an SEO indexing-policy change.
- Pre-commit: lint/build/diff-check PASS; `tests/share-metadata.mjs` PASS against production server with explicit Node public-data fixture preload: raw server HTML under Facebook/Twitter/WhatsApp user agents, correct per-URL metadata, canonical, home PNG dimensions/content type, unavailable records and legacy image endpoint. Magazine browser regression suite PASS. Fixture preload is QA only, never included in production startup.
- Bounds: live platform cache refresh and real social-app rendering not controlled/tested. Existing shares may retain cached previews until crawlers re-fetch. Public remote image crops are platform-dependent; no guarantee of identical rendering across platforms.

## Revision: Swara banner creatives, redaction staff, compact type and contest uploads
- Read authorized Swara Bestari repository `src/data/content/ads.json`, `src/pages/tentang.astro` and downloaded four currently active banner images via GitHub API. Inactive slots without creatives and old unreferenced images were not published. No Swara tariffs, reach/CTR claims or packages copied. Preserved original advertiser destination URLs; artwork converted to WebP at original dimensions.
- Four idempotent banner seed records: Fadil Labs billboard -> home_lead/gallery_top/work_top; Repoeblik Karikatoer halfpage -> home_sidebar/gallery_sidebar; Cilegon Enggih square -> editorial_middle/work_end; Studio Seni compact -> home_latest/editorial_end. Execute content seed only after asset deployment; existing sponsor logos untouched. Explicitly allow only four bundled asset paths in RPC and image constraint, retaining storage-object checks for admin uploads.
- Banner cards now show artwork without duplicated marketing copy/buttons, zero inner top/side/bottom padding, no crop or fixed height; original image aspect ratio preserved. Visible ad label stays separate above artwork.
- Redaksi archive box and public footer list exact source roles: Pimpinan Redaksi Indra Kusumah; Pimpinan Perusahaan Indra Kusumah; IT Fadil.
- Article body default 19 -> 16px, headings/deck also reduced responsively. Legacy work text 16px. Text-size controls retained. Contest primary poster is not cropped; gallery renders on published pages.
- Root upload bug fixed: FileList was cleared by input reset while auth awaited, before file iteration. Snapshot File[] synchronously before any await. Added explicit main-editor cover uploader and enabled contest gallery (formerly hidden by mode condition).
- Pre-commit tests PASS: lint/build/diff check; expanded magazine browser suite including image binary upload request size, cover+gallery paths retained on draft/publish, published hero/gallery visibility, default body font16px, zero inner banner gutters and natural aspect at 390/768/1440px, staff names. Ads/Form and raw social metadata suites also PASS. Fixture uploads, not production private admin sign-in.
- Live DB rollback PASS: imported banner save/edit, unknown local path rejection, non-admin rejection. Initial DB test exposed existing storage-only path constraint; fixed by separate exact-path whitelist constraint migration before rerun. No QA row retained. Bundled images remain publicly hosted and editable/replacable through admin; deletion of ad record does not delete bundled files.

## Inline article media, Swara-sized type and detailed first-party analytics
- CMS can upload an inline WebP at the saved body cursor, with alt text/caption and body preview. Existing gallery media can be inserted into body; markers can be moved/deleted with ordinary text. Cover/gallery flows and admin-only storage policy remain unchanged. Inline media is not rendered twice in the end gallery. No HTML injection or arbitrary remote image URLs are accepted by the body parser.
- Article title/deck/body sizes now follow the actual Swara article CSS: title clamp(2.2rem,5.6vw,4.4rem), deck clamp(1.05rem,1.7vw,1.35rem), body clamp(1.06rem,1.15vw,1.2rem), leading 1.78 and width 68ch. Existing font families retained; reading controls remain available.
- Analytics: 7/30/90-day ranges, current/previous period views and sessions (no unavailable 90-day comparison), daily zero-filled series, source/device distribution, 24 WIB hours, top 20 articles/pages, average active page time, publication/rubric totals, daily CSV, loading/error/retry and metric definitions. Existing all-time verified-work interactions are explicitly distinct.
- Privacy adaptation from Swara: no persistent visitor identity, IP, account identifier, full referrer or URL queries. Ephemeral sessionStorage UUID expires after 30-minute inactivity. No cross-session unique/returning-visitor claim. DNT/GPC, bot/headless filtering, public-route allowlist; private/auth routes not tracked. RLS denies direct table access; anonymous constrained write RPC and admin-only aggregate RPC. Raw retention cleanup occurs on valid tracking calls (90 days), not a scheduled job. Public counters remain approximate and can be influenced by forged client sessions; no impression/CTR/revenue claim.
- Migration 20261204133000_editorial_analytics.sql applied successfully. Live rollback-only SQL PASS: anon tracking, path rejection, dedup, heartbeat, 7 daily/24 hourly aggregates, admin success/non-admin denial; no QA rows retained.
- QA: lint/build PASS; browser CMS PASS (inline upload/preview/save/reopen/publish/public alt+caption, gallery dedup, cover regression, 390/768/1440); detailed analytics fixture PASS (filter/CSV/error/retry/responsive, private route exclusion, query stripping, DNT); banner/Form and metadata suites PASS. Parser unit test covers malformed markers, forbidden image paths and text preservation. Browser auth/upload/analytics data are fixtures, not a production authenticated E2E.

## Publisher identity, editorial team and Karya Guru
- Added publisher-supplied legal identity PT Krakatau Mediatama Perkasa / NPWP 619652969417000 to editorial page, public footer, and intake disclosure. No claim of independent legal verification. Added numbered Tim Redaksi: Hilal, Lingga Kusumah, Herman in editorial page and footer; retained existing leadership/IT.
- Added Karya Guru to canonical editorial rubric registry, category metadata/static route /rubrik/karya-guru, navigation/footer, homepage/archive filters and normal admin article CRUD. Same cover, inline media, gallery, draft/publish, placement and analytics scheme; no sample article fabricated. Participant legacy enum/seven-rubric archive intentionally unchanged. Google Form inbox accepts Karya Guru; external Google Form options were not edited, and intake page gives a contact fallback.
- Applied migration 20261204134000_karya_guru_rubric.sql: editorial rubric constraint, Form inbox constraint, analytics route allowlist. Existing rubric/legacy values and authorization rules preserved.
- Before commit: lint/build, all five CMS browser groups (11 categories, admin Karya Guru save, legal/team assertions, responsive widths), ad/Form browser, share metadata and inline parser tests PASS. Live rollback SQL PASS for Karya Guru create/edit/publish/delete, draft privacy, rubric analytics, category visit tracking and non-admin denial; no QA rows retained. Browser API interactions use fixtures, not authenticated production browser E2E.

## Classic-style visual editor and compact home modules
- Added Tiptap visual editing shared by Pos, Komik and Info Lomba, with Visual / Teks-HTML tabs, paragraph/headings, bold/italic/underline/strike, lists, quote, alignment, links/unlink, font family/size/color, horizontal rule, list indent, undo/redo, clear formatting, character insertion and fullscreen. This follows Classic Editor interaction patterns, not a claim of complete WordPress/plugin parity. Text mode retains legacy plain bodies; visual edits save a versioned rich-body marker in the existing body column, with allowlisted sanitation for preview/public output. Legacy image markers continue to render with alt/caption and no gallery duplication. Visual image insertion uses editor selection; source mode keeps textarea cursor. No DB column or RPC change needed.
- Home explore now selects up to four diverse rubric cards, prioritizes explicitly placed articles and fills from other published rows; an empty selected rubric has an explicit message. Latest cards: six visible below 768px/eight otherwise, with Lihat konten lainnya archive link. Replaced stretched participation box with compact rubric discovery links.
- Same existing home_lead/home_latest placement IDs, sponsor query and admin assignment contract retained. Lead: exactly two blocks, 70:30 of available column width excluding gap; latest: three bounded campaign blocks, two columns mobile. Missing campaigns get labeled availability cards, never fabricated advertisers. Full creative uses contain within capped-height blocks (intentional letterboxing rather than cropping). Admin slot labels/dimension guidance updated with frontend.
- QA before commit: lint/build, six browser CMS groups including visual bold/italic/font save-reopen-publish-public rendering across all three panels, 6/8 card caps, fallback content, explicit empty state, 2/3 ad counts, 70:30 at 390/768/1440 and height/overflow checks PASS. Banner/Form and crawler metadata regressions PASS; parser and sanitizer tests PASS including XSS/forbidden-style removal. Live rollback SQL confirms rich-body exact storage, draft privacy and publication via unchanged admin RPC. No production authenticated browser upload E2E claimed. npm audit reports zero vulnerabilities at install.

## Explicit ad inventory and natural-ratio mobile layouts
- Audit root causes: fixed 180/200/220px article/image heights letterboxed wide creatives; mobile still used narrow 70:30/two-column placeholder cards; editorial.css last-child rule centered Info Lomba; home companion blocks existed only visually, not as independent DB placements.
- Canonical AD_SLOTS now has 13 explicit placements. Existing home_lead/home_latest remain block 1; new home_lead_side/home_latest_2/home_latest_3 are independently selectable and queried with array overlap, then mapped to their exact block IDs (not arbitrary list ordering). Other gallery/work/article/logo placements retained. adBlockSlots shares group membership with public rendering. Dashboard inventory loads all pages independently of the paginated materials list and provides status, public location, per-slot add and active-campaign edit buttons. Existing ads/links untouched; unfilled blocks remain honestly labeled availability.
- Applied 20261204135000_explicit_home_ad_blocks.sql: expanded DB allowlist and trigger enforcing one active campaign per explicit home block, transaction advisory lock to serialize conflicting writes; existing admin-only RPC/Storage/URL/logo checks unchanged. Existing block-1 campaigns remain valid. Live rollback SQL PASS new-slot save/edit/public view, duplicate active rejection, deactivate/reassign/delete, non-admin denial. No QA campaigns persisted.
- Responsive decision: mobile (<768px) stacks both home groups in one column, preserves full-width native image aspect (zero letterbox padding, no crop/forced height); tablet/desktop lead remains 70:30 excluding gutter, latest three columns. Vacancy cards become small horizontal CTAs on mobile instead of tall faux banners. All rubric guide rows including last child use identical space-between alignment, margins and minimum touch height.
- Before commit: lint/build; CMS browser suite seven groups PASS including explicit campaign mapping/links, native image and block heights, compact empty slots, consistent rubric alignment, no page overflow at 320/360/390/640/768/1024/1440/1920. Admin ad/Form suite PASS 13 inventory/checkbox entries and per-slot add preselection for all five home blocks. Rich editor, inline parser, metadata regression suites retained. Browser data/auth mocked; SQL tests use actual production database with rollback. Full-page mobile fixture screenshot reviewed (.cache only).
