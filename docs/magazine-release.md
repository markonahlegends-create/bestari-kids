# Magazine / public-reader release

Owner explicitly approved no-login reading, likes, comments and sharing; email submission to alvarendrakusumah1804@gmail.com; anonymous interactions remain point-eligible.

- Home replaced with actual published-work magazine feed, orange editorial welcome/search, horizontal rubrics, featured lead and smaller cards, empty/error/retry states. No invented sample content/stats. Public dock: home, gallery, send work, editorial. Public login/register links removed from home/gallery/partnership; existing auth/admin/private dashboards remain accessible at their URLs and retain authorization. Signup is hidden from public navigation, **not disabled** at Auth level.
- `/kirim-karya` explains email workflow, alias, private-data minimization and under-18 adult/guardian consent. Mailto opens external email, no message sent by this release. Moderation/consent verification and importing email works remain manual editorial tasks; no automated inbox ingestion. Existing enrolled works retain owner points. New email-submitted works have no new automatic participant-account attribution workflow yet; do not promise an individual sender can inspect points without account setup.
- `/kerja-sama` now uses email contact instead of forcing a proposal login. Existing inquiry records retained privately, old RPC remains available. Five ad placement types retained.
- Live migration `magazine_public_readers` adds nullable account / opaque visitor UUID alternative on existing interactions, mutually exclusive identity check and unique daily-view/single-like/single-comment indexes per browser token. Direct table privileges remain revoked. reader_interact RPC callable without account only for approved/public work; server checks 20-second view start/finish, 60-second comment interval, max 10 comments/day, 200 newly-created interaction records/day per visitor. Comments pending until existing admin review; anonymous author displayed as Pembaca. Like cancellation and review withdrawal still correct point counts.
- Anonymous identity is random localStorage UUID, **client supplied and not verified**. It can be reset or spoofed. Rate limits are per token, NOT global IP/device/human anti-fraud. No CAPTCHA, IP rate limiter, unique-person proof or strong self-like prevention. Do not present resulting points as verified people, money or automatic prize entitlement. Recommend hardened server-issued token + bot protection before large campaigns, especially because owner elected to count anonymous points.
- Public views/likes/approved comments enter existing owner interaction-point formula (100 views =>1 capped2/work/month,10likes=>1 capped3,10approvedcomments=>2 capped4,combined10/owner/month; share0). Old authenticated RPC retained for compatibility; public interface now uses reader RPCs, so same human can have both identities. This is another acknowledged manipulation risk, not a unique-person leaderboard.
- Existing public comment read/admin queue functions changed to LEFT JOIN profiles with anonymous fallback alias; my_interaction_points includes anonymous rows rather than excluding NULL actor IDs. Private participant identities/documents never granted to anon.

QA: ESLint and production build passed19routes; browser-magazine fixture test passed no public login links, 360/768/1440 overflow check, anonymous like and pending-comment flow. Live rollback SQL tested anon like/unlike/status, pending-comment nonvisibility, early view not active; fixture rows rolled back. New public-write model does not have production load/bot-resistance assurance; real phone/WhatsApp and email editorial workflow require operator testing. Historical UI suites referring to old homepage/login-required interactions need new acceptance expectations.

## Approved editorial identity

Homepage now uses the selected desktop/mobile magazine direction: ivory paper,
terracotta/teal/gold accents, typographic masthead, rubric filters, lead story,
three-column desktop reading area, responsive cards and the retained mobile dock.
The selected raster logo is used in the masthead/footer and cropped into application
icons, Apple touch icon, and favicon. `app/manifest.ts` supplies standalone-app metadata.
These are raster assets, not a vector logo master. Existing installations may cache icons.

All story titles, excerpts, dates and images come from published Supabase records.
Sections disappear when insufficient content exists; no popularity or readership ranking
is invented. Works without a photo receive a clearly decorative book motif, not a
stock photograph presented as the work. Homepage fixture QA covers 360/768/1440px,
16 works, category filtering, empty/error/retry states and app manifest. Existing
anonymous-interaction and admin-menu browser checks also passed. Fixtures do not
verify remote image retrieval or physical installed-device behavior.

## Reference-image revision

- Shared `SiteFrame` now supplies the same transparent-logo masthead, navigation,
  corner ornaments and footer on public, story, account and protected workspace routes.
- `heritage.css` aligns gallery, reading, submissions, partnership, authentication,
  dashboard and CMS surfaces with the ivory/ink/terracotta magazine identity.
- Homepage follows the attached reference hierarchy: photographic mission lead,
  illustrated story choice, three editorial columns, stacked features, quote,
  panorama banner, four-card row, compact partnership strip and landscape closing.
- Five generated editorial illustrations are optimized WebP assets. Disclosure in
  the shared footer and story captions distinguishes them from participant artwork.
  Real published participant cards keep their actual first photo (or book motif).
- Six original introductory learning texts live in `lib/editorial-stories.ts` and
  `/cerita/[slug]`, separate from participant points and the Supabase editorial CMS.
  They have no invented publication dates, readership rankings or documentary claims.
  They are code-managed; the existing CMS entries remain independently editable.
- No nonfunctional video controls or fictitious social links were added. The culture
  banner links to a real reading page. Active sponsor records still populate the sidebar.
- Browser fixtures passed public routes at 360/768/1440px, authenticated workspace
  routes at 360/1440px, working story/filter links, mobile admin entry and anonymous
  likes/comments. These are browser fixtures, not live content/storage or physical
  installed-app verification. Pixel-identical rendering is not claimed.

## Additional publication ad spaces

Removed the requested AI sentence from the shared footer; article-specific image
captions are unchanged. Added an in-flow magazine ad variant at the homepage lead
and after the latest row, in the introductory stories (reading break and ending),
and before/after participant reading content. CMS editorial article placements
now use the same variant. Every placement is labelled IKLAN, links to the existing
partnership page when vacant, and displays active sponsor records when available.
No new advertiser records, billing, impression metrics or per-slot targeting added.

## Unified private workspace and contact

Dedicated `WorkspaceFrame` and `studio.css` provide admin and user dashboards with
an ivory sidebar, teal editorial welcome panel, terracotta actions, grouped navigation,
consistent forms/cards and compact horizontally scrollable mobile navigation. Public
masthead/footer are replaced (not duplicated) on private routes. Existing page-level
identity, sign-out, account gates and all Supabase permissions/RPCs remain in place.
No database migration or role changes are needed for this information architecture.
Admin navigation groups moderation, statistics, editorial CMS, participant review,
account directory, ads and partnership inquiries. User navigation groups overview,
submissions, notifications, package creation, profile/participants. URL query states
remain bookmarkable. Failed statistics requests no longer render zero-valued charts.

`/kontak` displays the user-provided Cilegon - Banten location, editorial email,
+62 819-4993-5400 and website, with mailto/tel/WhatsApp links. No precise street address,
opening hours, operator identity or response-time promise is invented. Accessible
from the public header/footer, mobile More menu and workspace help links. Existing
minor/guardian submission guidance is preserved.

Browser fixture checks cover public/contact pages at 360/768/1440px, private layouts
at 360/1440px, contact link targets, sidebar-to-CMS tab navigation, user notification
URL state, mobile admin entry and anonymous interactions. This is not a live privileged
CRUD or physical device test.

## Restore the original seven rubrics

`lib/rubrics.ts` is the canonical ordered list matching the existing submission enum:
Puisi, Cerpen, Jurnalistik, Visual Art, Gambar Mewarnai, Komik, Poster. Public navigation,
footer, homepage filters, gallery, package selection, moderator/user list filters and
new editorial CMS choices now use it. No new participant rubric or SQL enum migration.

Gallery and private lists support `?rubrik=...`; database category predicates apply
before server pagination, and invalid values fall back to all categories. Dashboard
rubric cards link to moderator queues, the user's own submissions and preselected
new packages. Revision packages retain their stored rubric. Each rubric reuses the
original `packageRules` audience/minimum/media guidance, including paired coloring
photos, ordered comic pages and the 1,000-character journalism limit.

Magazine-level Sastra/Budaya/Multimedia grouping labels no longer replace participant
rubrics. Art learning reads are labelled Visual Art; cultural essays are explicitly
Catatan budaya under editorial reading, not silently recategorized as participant
journalism. Existing database records/custom historical editorial labels are preserved;
the CMS shows any legacy label when editing rather than silently overwriting it.

Rubric fixture QA checks all seven gallery query predicates, private rubric filters,
seven dashboard cards, package URL preset, CMS selection and invalid URL handling.

## Banner / partnership / Google Form intake
- Admin Kelola iklan: client image decode/re-encode (JPG/PNG/WebP source <=8MB; WebP output <=2MB), dedicated PUBLIC ad-only bucket, admin-only inserts, eleven explicit slot IDs shared by public placements and picker. Legacy text sponsors default to all slots. Three ads per slot, stable ID order, no scheduling/CTR/rotation. Unlinked images are not auto-deleted.
- Public partnership form now writes private inquiry records without login, with adult contact and visitor-ID throttle (not anti-bot/person verification). Admin lists both legacy account inquiries and public inquiries. Manual new/contacted/closed workflow, not automatic email/payment/booking.
- Google Form intake: private config stores SHA256 token only; separate private idempotent inbox (form ID + response ID), admin-only read/review, guardian-verification gate on approval. Approval does not publish, award points, bypass existing package eligibility, or auto-send email. Public page shows truthful not-configured state until URL is saved.
- Actual Google Form NOT created/authorized in this session: Drive cannot author Forms questions or execute Apps Script. `public/setup/bestari-google-form.gs` creates a private response Sheet and seven rubric branches; links to private Drive assets rather than unsupported native upload questions. Adult operator must execute/authorize, configure secret via dashboard/Script Properties, install triggers and verify all branches plus live sync. Rubric package count/age/file access are manual admin checks. Retry batches 25/hour with cursor; duplicates safe.
- Setup artifacts uploaded to user's Drive: script ID `1wuCfUqyn1bTcgvS2S_Xey6X_9XwPrs6l`, instructions ID `1RmLTmZS7HiL4AsWpUura6F-hJf0yTDbL`. These are templates, NOT a working Form link.
- Live additive migrations applied to dedicated Bestari project only: ad_banner_and_public_partnership, private_google_form_review_inbox, form_intake_conflict_constraint. Combined canonical SQL in `supabase/migrations/20261204100000_ad_banner_and_form_intake.sql`.
- Live transaction/rollback smoke PASS: configure token, receive, duplicate idempotency, review/read, guardian guard, non-admin guard, invalid-token guard. Public cannot SELECT inbox or execute admin inbox. No test Form/config/response persisted.
- Local lint and production build PASS. Fixture browser-rubrics/editorial/ads-forms PASS. Browser fixtures test controls/slot save/active-inactive Form links/public partnership, not privileged live banner upload or Google end-to-end.
