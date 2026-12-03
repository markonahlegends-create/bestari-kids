# Restricted adult production pilot

## Implemented

- Admin queue filters: all, pending, revision, approved private, public.
- Private admin inbox for new submissions and resubmissions; visible-page polling
  every 15 seconds and on focus. Inbox acknowledgement is owner-only.
- `/dashboard/karya/[id]`: owner/admin detail and moderation history from private
  notification events. Historical events before notification rollout are not
  reconstructed. No emails or reviewer identifiers appear in public gallery.
- Live body character count uses Unicode code points, including spaces and line
  breaks. Title excluded. No maximum length imposed until agreed.
- `/auth/forgot` and `/auth/reset`: request recovery, handle expired links, confirm
  password, update authenticated session's password and sign out. PKCE requires
  the same browser/origin used to request recovery. Never share recovery links.
- Production and stable branch-preview reset URLs added to Auth allowlist;
  email confirmation remains mandatory.

## Verified

Lint/build pass. Database transaction test PASS for admin new-work/revision
inbox, owner/admin history, unrelated member detail/history isolation, and
inability of admins to acknowledge another member's inbox. Fixtures rolled back.

## SMTP: owner configuration required

Custom SMTP is NOT configured. The exposed connector cannot set SMTP fields.
In the dedicated project's Supabase Authentication email/SMTP settings, configure
an owner-selected transactional provider with verified sender/domain. Enter
host, port, username and password directly in the secure provider UI, never
in chat or Git. Verify SPF/DKIM as required by that provider; choose DMARC policy
with the domain owner. Do not change DNS for an unapproved domain.

Test signup confirmation and password recovery using an adult tester account;
check expiry, single-use link, spam and resend/rate-limit behavior. Avoid repeated
requests: default project email quota was 2/hour before this change. Delivery and
full browser reset flow remain untested by the agent.

## Access and rollout

Production deployment does not authorize student access or public signup rollout.
Retain Vercel SSO (`all_except_custom_domains` observed) and do not add a public
custom domain without a separate decision. Only adult testers with fictional
content. Authentication sessions are origin-specific: testers moving from preview
to production must sign in again, but keep the same Supabase account/data.

Browser acceptance: test each filter; new/revised inbox update; read state;
owner/admin detail and history; unrelated member denied; `A B` must count as 3;
forgot-password delivery, expired/reused link and new-password login. Never reset
another person's account for testing.
