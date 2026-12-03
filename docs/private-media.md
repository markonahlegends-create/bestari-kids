# Private rubric packages (adult fictional pilot)

Entry: `/dashboard/unggah`; rejected package revision: `?revisi=<uuid>`.
Dashboard and admin detail links load authenticated private photos. Public gallery remains text/alias only. Five rubric forms, metadata, ordered Before/After, originality/source-quality declarations. Poetry requires one illustration on the first title; later illustrations optional. Legacy text-only drafts/forms remain separate.

Storage: private `bestari-private-works`, 5 MiB JPEG, minimum 600×600 / maximum 16 MP, 24 slots/account, six titles/package. Edge decodes/re-encodes pixels, stripping metadata. 300 dpi and ownership are declarations, not automated verification. No public or signed photo URLs. Photo removal from form detaches selection; permanent removal requires loose-photo manager. No automatic retention deletion. Package text is not autosaved (explicit warning).

Database writes use RPC and preserve moderation/history/notifications/throttle. Authenticated clients cannot set work_package or write/verify photos directly (column grants); service-role Edge processing only. Admins read attached photos, never unattached owner uploads. Text-only visual categories prohibited by constraint.

Validation executed: lint, production build/TypeScript, 25 existing fixture browser regressions (including 40 responsive cases), new five-rubric form test at 360/768/1440; live transaction/rollback SQL `supabase/tests/private_media.sql` passed ownership, verification, reuse, revision, length and private bucket checks. Browser tests use fictional mocked API, NOT real Storage upload. Authenticated real JPEG upload/re-encode/download and edge resource limits still need end-to-end verification; SQL fixtures deliberately write no object bytes. Do not treat deployment as proof of end-to-end media success.

Pilot remains adult testers with fictional works only. No student identity/access, automatic photo publication, or enforced two-day editorial cooldown. Existing 60-second/10 rolling-24h anti-spam is separate.

## Update: curated public photos and reading channel

Supersedes the text-only publication limitation above: at the owner's request, verified photos attached to approved, explicitly published works are now readable through `published_work_photos` and a scoped Storage SELECT policy. Bucket remains private; no signed URLs. Pending/rejected/unattached photos and raw tables remain inaccessible publicly. Withdrawal removes future API/Storage access, but cannot retract files already downloaded by visitors. Existing published packages follow the same publication state. Admin confirmation explicitly includes photos.

`/karya` shows at most two opening sentences / 240-character excerpt plus cover, read-more link and reading estimate. `/karya/[id]` fetches only the public view; full text and all attached curated photos with Before/After captions are available there. No-photo legacy text works get a typographic placeholder, not a fabricated work image. Responsive three-width reading tests cover 7k+ character text, cover load, navigation, image failure and withdrawn works. Existing 25 browser regressions pass. Live rollback SQL `published_photos.sql` verifies anonymous metadata/Storage access only while approved+published, and withdrawal denial. These tests do not assert real JPEG Edge upload performance.
