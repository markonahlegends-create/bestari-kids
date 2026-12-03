create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  alias varchar(20) not null check (char_length(alias) between 3 and 20 and alias ~ '^[A-Za-z][A-Za-z0-9_-]{2,19}$'),
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_alias_lower_unique_idx on public.profiles (lower(alias));
create unique index if not exists profiles_single_admin_idx on public.profiles (role) where role = 'admin';

create or replace function public.enforce_adult_demo_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'adult_test_confirmed', 'false') <> 'true' then
    raise exception 'Bestari Kids pilot signup is limited to self-confirmed adult testers using fictional data.';
  end if;
  return new;
end;
$$;

create or replace function public.create_bestari_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_alias text;
begin
  requested_alias := trim(coalesce(new.raw_user_meta_data ->> 'alias', ''));
  if requested_alias !~ '^[A-Za-z][A-Za-z0-9_-]{2,19}$' then
    requested_alias := 'member_' || left(replace(new.id::text, '-', ''), 10);
  end if;
  insert into public.profiles (id, alias)
  values (new.id, requested_alias)
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.is_bestari_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

drop trigger if exists bestari_adult_demo_signup on auth.users;
create trigger bestari_adult_demo_signup
before insert on auth.users
for each row execute function public.enforce_adult_demo_signup();

drop trigger if exists bestari_profile_after_signup on auth.users;
create trigger bestari_profile_after_signup
after insert on auth.users
for each row execute function public.create_bestari_profile();

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('Puisi', 'Cerpen', 'Jurnalistik')),
  title text not null check (char_length(trim(title)) between 1 and 160),
  content text not null check (char_length(trim(content)) > 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_public boolean not null default false,
  reviewer_note text,
  reviewer_id uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  constraint submissions_public_requires_approval check (not is_public or (status = 'approved' and published_at is not null))
);

create index if not exists submissions_user_created_idx on public.submissions (user_id, created_at desc);
create index if not exists submissions_review_queue_idx on public.submissions (status, created_at desc);
create index if not exists submissions_public_feed_idx on public.submissions (published_at desc) where is_public and status = 'approved';

alter table public.profiles enable row level security;
alter table public.submissions enable row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.submissions from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (alias) on public.profiles to authenticated;
grant select on public.submissions to anon, authenticated;
grant insert (user_id, category, title, content) on public.submissions to authenticated;
grant update (status, is_public, reviewer_note, reviewer_id, reviewed_at, published_at) on public.submissions to authenticated;
grant delete on public.submissions to authenticated;
grant execute on function public.is_bestari_admin() to authenticated;

create policy profiles_read_self_or_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_bestari_admin()));

create policy profiles_update_own_alias
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy submissions_read_owner_admin_or_published
on public.submissions for select to anon, authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_bestari_admin())
  or (status = 'approved' and is_public and published_at is not null)
);

create policy submissions_insert_own_pending
on public.submissions for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and not is_public
  and published_at is null
  and reviewer_id is null
  and reviewed_at is null
);

create policy submissions_update_admin_only
on public.submissions for update to authenticated
using ((select public.is_bestari_admin()))
with check ((select public.is_bestari_admin()));

create policy submissions_delete_own_pending
on public.submissions for delete to authenticated
using (user_id = (select auth.uid()) and status = 'pending' and not is_public);
