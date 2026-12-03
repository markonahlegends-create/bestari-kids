# Private rubric packages (adult fictional pilot)

Entry: `/dashboard/unggah`; rejected package revision: `?revisi=<uuid>`.
Dashboard and admin detail links load authenticated private photos. Public gallery remains text/alias only. Five rubric forms, metadata, ordered Before/After, originality/source-quality declarations. Poetry requires one illustration on the first title; later illustrations optional. Legacy text-only drafts/forms remain separate.

Storage: private `bestari-private-works`, 5 MiB JPEG, minimum 600×600 / maximum 16 MP, 24 slots/account, six titles/package. Edge decodes/re-encodes pixels, stripping metadata. 300 dpi and ownership are declarations, not automated verification. No public or signed photo URLs. Photo removal from form detaches selection; permanent removal requires loose-photo manager. No automatic retention deletion. Package text is not autosaved (explicit warning).

Database writes use RPC and preserve moderation/history/notifications/throttle. Authenticated clients cannot set work_package or write/verify photos directly (column grants); service-role Edge processing only. Admins read attached photos, never unattached owner uploads. Text-only visual categories prohibited by constraint.

Validation executed: lint, production build/TypeScript, 25 existing fixture browser regressions (including 40 responsive cases), new five-rubric form test at 360/768/1440; live transaction/rollback SQL `supabase/tests/private_media.sql` passed ownership, verification, reuse, revision, length and private bucket checks. Browser tests use fictional mocked API, NOT real Storage upload. Authenticated real JPEG upload/re-encode/download and edge resource limits still need end-to-end verification; SQL fixtures deliberately write no object bytes. Do not treat deployment as proof of end-to-end media success.

Pilot remains adult testers with fictional works only. No student identity/access, automatic photo publication, or enforced two-day editorial cooldown. Existing 60-second/10 rolling-24h anti-spam is separate.
