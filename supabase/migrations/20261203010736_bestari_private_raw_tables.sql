-- Published aliases/text belong only in the curated view, not raw tables.
drop policy if exists profiles_read_self_admin_or_published_alias on public.profiles;
create policy profiles_read_self_or_admin on public.profiles
for select to authenticated
using (id = (select auth.uid()) or (select public.is_bestari_admin()));

drop policy if exists submissions_read_owner_admin_or_published on public.submissions;
create policy submissions_read_owner_or_admin on public.submissions
for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_bestari_admin()));
