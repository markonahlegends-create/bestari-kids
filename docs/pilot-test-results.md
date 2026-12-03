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
