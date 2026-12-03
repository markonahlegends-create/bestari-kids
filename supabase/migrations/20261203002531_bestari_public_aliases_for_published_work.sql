grant execute on function public.is_bestari_admin() to anon, authenticated;
grant select on public.profiles to anon;

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_admin_or_published_alias
on public.profiles for select to anon, authenticated
using (
  id = (select auth.uid())
  or (select public.is_bestari_admin())
  or exists (
    select 1 from public.submissions s
    where s.user_id = profiles.id
      and s.status = 'approved'
      and s.is_public
      and s.published_at is not null
  )
);
