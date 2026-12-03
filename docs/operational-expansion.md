# Operational expansion decisions and delivery status

## Owner decisions (latest instructions)
- Under-18 profiles should be managed by a responsible adult account/email; owner approved this architecture.
- Operator identity/contact details are being prepared; do not invent them.
- Advertiser onboarding begins with a manually handled quotation request, no online payments.
- Owner explicitly requests activating child access now, superseding earlier adult-only launch intent. This is authorization/intent, NOT evidence the implementation or legal review is complete.
- Requested: parent/guardian/teacher name, school, class, private consent/recommendation file, downloadable letter template, admin enrollment approval; age-18+ pathway; user/admin profiles; editorial publishing; user/ad management; advertiser statistics; compact UI and paginated inbox; remove demo wording without misrepresenting synthetic content as real.
- Parent/legal guardian consent and teacher recommendation are distinct. Do not claim a letter or admin review alone guarantees legal compliance.

## Implemented this increment
- Owner's F. Komik: all 11 rules, SMP/SMA, maximum one title, title/year, conventional A4 vs carousel, maximum 15 pages, free panels, original non-AI JPG/high-resolution/300 dpi, free theme without SARA, two-day editorial wording, identity/same-account requirements and supplied editorial disclaimer.
- G. Poster: all 10 supplied rules (owner numbering skipped #6; presentation uses continuous numbering, no rule invented): SD/SMP/SMA, maximum three titles, media/size/year, matching quality/originality/theme/identity/account/disclaimer requirements.
- C–G guidelines collapsed by default with rubric anchor navigation, responsive layout and explicit upload support status. Editorial disclaimer is recorded as supplied, not represented as an enforceable legal waiver.
- Monthly points progress now correctly shows combined work+interaction total /40, with separate /30 and /10 breakdown. Previously progress bar showed only work points.
- Lint/build and guidelines + points browser suites passed at 360/768/1440.

## Still not implemented / not active
- Komik/Poster upload schemas/forms and 15-page comic sequencing are NOT enabled by adding editorial text. Existing 5-rubric backend remains unchanged. UI explicitly states this.
- Child enrollment/profile/consent file storage, admin approval, parent-managed dependent identity/authorization and downloadable consent template are not implemented yet; child access is not active. Current adult gate remains, despite requested future activation. Do not describe removal of adult gate as complete or silently collect child data through the adult form.
- Operator identity/contact and applicable privacy/consent/retention policies still outstanding.
- Adult/admin profile pages, editorial role publishing, user management, ad inventory/leads/statistics, inbox overhaul and global copy audit remain backlog. Existing adult-only/fictitious warnings were not globally removed in advance of working replacement flows.

## Next implementation slice
Build parent-managed dependent enrollment with private identity/consent tables, RLS, verified adult ownership, explicit pending/approved/rejected server-enforced capabilities, reviewer audit log and separate consent vs teacher recommendation. Then profile UI and compact admin enrollment queue. Avoid public child identity/school/class or behavioral ads. Don't mark legal compliance as verified without the relevant review.
