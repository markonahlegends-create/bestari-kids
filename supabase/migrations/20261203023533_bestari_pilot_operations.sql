-- Operational throttles, not editorial frequency/length rules.
create table public.pilot_write_events (
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default clock_timestamp()
);
create index pilot_write_events_owner_time on public.pilot_write_events(user_id,created_at);
alter table public.pilot_write_events enable row level security;
revoke all on public.pilot_write_events from public,anon,authenticated;
create function public.guard_pilot_writes() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='UPDATE' then
  if not (old.status='rejected' and new.status='pending') then return new; end if;
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,723));
 delete from public.pilot_write_events where user_id=new.user_id and created_at < clock_timestamp()-interval '24 hours';
 if exists(select 1 from public.pilot_write_events where user_id=new.user_id and created_at > clock_timestamp()-interval '60 seconds') then
  raise exception using errcode='P0001',message='PILOT_RATE_LIMIT: Tunggu 60 detik sebelum mengirim karya atau revisi berikutnya.';
 end if;
 if (select count(*) from public.pilot_write_events where user_id=new.user_id)>=10 then
  raise exception using errcode='P0001',message='PILOT_RATE_LIMIT: Batas keamanan 10 kiriman/revisi per 24 jam tercapai.';
 end if;
 insert into public.pilot_write_events(user_id) values(new.user_id);
 return new;
end $$;
revoke all on function public.guard_pilot_writes() from public,anon,authenticated;
create trigger bestari_write_guard before insert or update on public.submissions for each row execute function public.guard_pilot_writes();

-- No message, stack, email, token, work title or content is accepted.
create table public.pilot_error_events (
 user_id uuid not null references public.profiles(id) on delete cascade,
 code text not null check(code in ('data_load','submission_write','moderation_write','unexpected_ui')),
 path text not null check(path in ('dashboard','admin','gallery','other')),
 created_at timestamptz not null default clock_timestamp()
);
create index pilot_error_events_time on public.pilot_error_events(created_at);
create index pilot_error_events_owner_time on public.pilot_error_events(user_id,created_at);
alter table public.pilot_error_events enable row level security;
revoke all on public.pilot_error_events from public,anon,authenticated;
create function public.report_pilot_error(error_code text,page_path text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or not exists(select 1 from public.profiles where id=actor) then return; end if;
 if error_code not in ('data_load','submission_write','moderation_write','unexpected_ui') or page_path not in ('dashboard','admin','gallery','other') then return; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,724));
 delete from public.pilot_error_events where created_at<clock_timestamp()-interval '30 days';
 if (select count(*) from public.pilot_error_events where user_id=actor and created_at>clock_timestamp()-interval '1 minute')>=5 then return; end if;
 insert into public.pilot_error_events(user_id,code,path) values(actor,error_code,page_path);
end $$;
revoke all on function public.report_pilot_error(text,text) from public,anon;
grant execute on function public.report_pilot_error(text,text) to authenticated;
create function public.pilot_error_summary() returns table(code text,path text,occurrences bigint,last_seen timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_bestari_admin() then raise exception 'Admin only' using errcode='42501'; end if;
 return query select e.code,e.path,count(*),max(e.created_at) from public.pilot_error_events e
 where e.created_at>clock_timestamp()-interval '24 hours' group by e.code,e.path order by max(e.created_at) desc;
end $$;
revoke all on function public.pilot_error_summary() from public,anon;
grant execute on function public.pilot_error_summary() to authenticated;
