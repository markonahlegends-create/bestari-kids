# Adult pilot validation

## Database checks executed

Dedicated Bestari Kids Supabase project only. Migration
`20261203010736_bestari_private_raw_tables` applied. Raw profiles/submissions
now allow reads by owner/admin only; the curated public view remains available.
This also prevents signed-in members reading reviewer IDs/notes on other
members' published submissions.

`supabase/tests/pilot_rls.sql` was executed through the connector with two
transaction-only fictional users and JWT subject/role simulation. Result: PASS.
All fixtures rolled back. No existing submissions were changed.

Verified:
- Member B cannot read member A's private submission/profile.
- Owner can read own submission, but cannot approve or publish it.
- Member cannot moderate another user's submission or promote their own role.
- Admin approval stays private until explicit publication.
- Curated publication is readable by authenticated members and anon.
- Other members cannot read raw published submission metadata.
- Anon cannot read raw submissions.
- Admin withdrawal removes work from the public view.
- Admin revision status/note persists within the test and stays off the view.

These are database authorization tests, not browser E2E tests or a complete
security audit. The owner previously confirmed live signup, email confirmation,
first-admin activation, approval and public-gallery display.

## UI checks

Lint and Next production build pass. Updated status badges, private-approved
count, gallery refresh button, homepage example/live links and obsolete copy.

## Remaining browser acceptance

On the updated preview, use two adult tester sessions to confirm empty admin
access for members, private submission isolation, revision notes, withdrawal,
refresh, counts, and explicit publication. No production promotion or opening
student access is included in this change. SMTP delivery reliability remains a
separate readiness item.

## Revision workflow and in-app notifications

Migration `20261203011657_bestari_revisions_notifications` applied. Owner-only
`resubmit_revision` RPC edits rejected private submissions atomically and resets
them to pending/private with review metadata cleared. No direct content UPDATE
grants added. Review history messages remain in private notifications.

Database transaction test PASS: cross-owner revision denied; owner revision
updates text/category/title and resets review state; pending work cannot be
revised again; notification ownership isolation and read acknowledgement; five
lifecycle events (revision request, resubmission, approval, publication,
withdrawal). Fictional fixtures rolled back, existing submissions untouched.
Existing approved/rejected works seeded with their current state notification.

Dashboard now displays up to 50 recent notifications with unread count and
read acknowledgement; polls every 15 seconds while visible and on window focus.
No email or browser push delivery. Browser acceptance remains to be confirmed:
click Edit & kirim ulang revisi, verify prefilled fields/admin note, submit, then
check pending state and admin queue. Test read state survives a page reload.
