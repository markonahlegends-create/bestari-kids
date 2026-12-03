create or replace view public.published_works
with (security_barrier = true) as
select
  s.id,
  s.category,
  s.title,
  s.content,
  s.published_at,
  p.alias as author_alias
from public.submissions s
join public.profiles p on p.id = s.user_id
where s.status = 'approved'
  and s.is_public = true
  and s.published_at is not null;

revoke all on public.published_works from public, anon, authenticated;
grant select on public.published_works to anon, authenticated;

-- Anonymous clients receive only the curated view; never raw profiles or submissions.
revoke all on public.profiles from public, anon;
revoke all on public.submissions from public, anon;
