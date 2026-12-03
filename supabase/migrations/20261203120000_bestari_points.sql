-- First-approval identity survives revisions; clients cannot write awards/timestamps.
create table public.work_point_origins (
 submission_id uuid primary key references public.submissions(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 first_approved_at timestamptz not null,
 month_key date not null
);
alter table public.work_point_origins enable row level security;
revoke all on public.work_point_origins from public,anon,authenticated;
create index work_point_origins_owner on public.work_point_origins(user_id,month_key,first_approved_at,submission_id);
create function public.record_work_point_origin() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='approved' then
  insert into public.work_point_origins(submission_id,user_id,first_approved_at,month_key)
  values(new.id,new.user_id,statement_timestamp(),date_trunc('month',statement_timestamp() at time zone 'Asia/Jakarta')::date)
  on conflict(submission_id) do nothing;
 end if;
 return new;
end $$;
revoke all on function public.record_work_point_origin() from public,anon,authenticated;
create trigger bestari_first_approval_points after insert or update of status on public.submissions
for each row execute function public.record_work_point_origin();
-- Existing approved pilot submissions participate; reviewed_at is the best historical timestamp available.
insert into public.work_point_origins(submission_id,user_id,first_approved_at,month_key)
select id,user_id,coalesce(reviewed_at,created_at),date_trunc('month',coalesce(reviewed_at,created_at) at time zone 'Asia/Jakarta')::date
from public.submissions where status='approved';

create function public.my_work_points(history_offset integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
with ranked as (
 select s.id,s.title,s.status,o.first_approved_at,o.month_key,
 count(*) filter(where s.status='approved') over(partition by o.month_key order by o.first_approved_at,s.id rows unbounded preceding) as slot
 from public.work_point_origins o join public.submissions s on s.id=o.submission_id and s.user_id=o.user_id
 where o.user_id=auth.uid()
), scored as (
 select *,case when status='approved' and slot<=3 then 10 else 0 end as points,
 case when status<>'approved' then 'Persetujuan dicabut / menunggu revisi' when slot>3 then 'Batas 3 paket pada bulan tersebut' else 'Paket disetujui' end as reason
 from ranked
), page as (
 select id,title,status,first_approved_at,month_key,points,reason from scored
 order by first_approved_at desc,id desc limit 10 offset greatest(0,least(coalesce(history_offset,0),1000000))
)
select jsonb_build_object(
 'total',coalesce((select sum(points) from scored),0),
 'month_total',coalesce((select sum(points) from scored where month_key=date_trunc('month',now() at time zone 'Asia/Jakarta')::date),0),
 'month_key',to_char(now() at time zone 'Asia/Jakarta','YYYY-MM'),
 'count',(select count(*) from scored),
 'items',coalesce((select jsonb_agg(to_jsonb(page)) from page),'[]'::jsonb)
);
$$;
revoke all on function public.my_work_points(integer) from public,anon;
grant execute on function public.my_work_points(integer) to authenticated;
