create table public.work_interactions (
 id uuid primary key default gen_random_uuid(),
 work_id uuid not null references public.submissions(id) on delete cascade,
 actor_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('view','like','comment')),
 day_key date not null default (now() at time zone 'Asia/Jakarta')::date,
 created_at timestamptz not null default now(),
 active boolean not null default false,
 body text not null default '',
 moderation text not null default 'pending' check(moderation in ('pending','approved','rejected')),
 approved_at timestamptz,
 reviewer_id uuid references public.profiles(id),
 note text not null default ''
);
create unique index interaction_daily_view on public.work_interactions(work_id,actor_id,day_key) where kind='view';
create unique index interaction_single_reaction on public.work_interactions(work_id,actor_id,kind) where kind in ('like','comment');
create index interaction_work on public.work_interactions(work_id,kind);
alter table public.work_interactions enable row level security;
revoke all on public.work_interactions from public,anon,authenticated;

create function public.interact_work(target uuid, action text, message text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); w public.submissions; item public.work_interactions;
begin
 if actor is null or not exists(select 1 from auth.users where id=actor and email_confirmed_at is not null and raw_user_meta_data->>'adult_test_confirmed'='true') then raise exception 'Masuk dengan akun tester dewasa terverifikasi.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,726));
 select * into w from public.submissions where id=target for share;
 if w.id is null or w.status<>'approved' or not w.is_public then raise exception 'Karya tidak tersedia untuk interaksi.'; end if;
 if w.user_id=actor then raise exception 'Interaksi karya sendiri tidak dihitung.'; end if;
 if action='view_start' then
  insert into public.work_interactions(work_id,actor_id,kind) values(target,actor,'view') on conflict do nothing;
 elsif action='view_finish' then
  update public.work_interactions set active=true where work_id=target and actor_id=actor and kind='view' and day_key=(now() at time zone 'Asia/Jakarta')::date and created_at<=clock_timestamp()-interval '20 seconds';
 elsif action in ('like','unlike') then
  insert into public.work_interactions(work_id,actor_id,kind,active) values(target,actor,'like',action='like')
  on conflict(work_id,actor_id,kind) where kind in ('like','comment') do update set active=excluded.active;
 elsif action='comment' then
  if char_length(trim(message)) not between 20 and 2000 or cardinality(regexp_split_to_array(trim(message),E'\\s+'))<8 then raise exception 'Komentar minimal 8 kata, 20–2.000 karakter.'; end if;
  select * into item from public.work_interactions where work_id=target and actor_id=actor and kind='comment' for update;
  if item.id is not null then raise exception 'Satu komentar per akun per karya. Hubungi admin untuk penghapusan.'; end if;
  if (select count(*) from public.work_interactions where actor_id=actor and kind='comment' and created_at>now()-interval '24 hours')>=10 or exists(select 1 from public.work_interactions where actor_id=actor and kind='comment' and created_at>now()-interval '60 seconds') then raise exception 'Batas komentar: tunggu 60 detik, maksimal 10 per 24 jam.'; end if;
  insert into public.work_interactions(work_id,actor_id,kind,body) values(target,actor,'comment',trim(message));
 else raise exception 'Aksi tidak valid.';
 end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.interact_work(uuid,text,text) from public,anon;
grant execute on function public.interact_work(uuid,text,text) to authenticated;

create function public.read_work_interactions(target uuid, page_offset integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
select case when exists(select 1 from public.submissions where id=target and status='approved' and is_public) then jsonb_build_object(
 'views',(select count(*) from public.work_interactions where work_id=target and kind='view' and active),
 'likes',(select count(*) from public.work_interactions where work_id=target and kind='like' and active),
 'liked',exists(select 1 from public.work_interactions where work_id=target and kind='like' and active and actor_id=auth.uid()),
 'commented',exists(select 1 from public.work_interactions where work_id=target and kind='comment' and actor_id=auth.uid()),
 'comment_count',(select count(*) from public.work_interactions where work_id=target and kind='comment' and moderation='approved'),
 'comments',coalesce((select jsonb_agg(x) from (select i.id,i.body,p.alias from public.work_interactions i join public.profiles p on p.id=i.actor_id where i.work_id=target and i.kind='comment' and i.moderation='approved' order by i.created_at desc,i.id limit 10 offset greatest(0,least(coalesce(page_offset,0),1000000)))x),'[]'::jsonb)) else null end;
$$;
revoke all on function public.read_work_interactions(uuid,integer) from public;
grant execute on function public.read_work_interactions(uuid,integer) to anon,authenticated;

create function public.review_work_comment(comment_id uuid, decision text, review_note text default '') returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin'; end if;
 if decision not in ('approved','rejected') or length(review_note)>500 then raise exception 'Keputusan/catatan tidak valid'; end if;
 update public.work_interactions set moderation=decision,approved_at=case when decision='approved' then coalesce(approved_at,clock_timestamp()) else approved_at end,reviewer_id=auth.uid(),note=review_note where id=comment_id and kind='comment';
 if not found then raise exception 'Komentar tidak ditemukan'; end if;
end $$;
revoke all on function public.review_work_comment(uuid,text,text) from public,anon;
grant execute on function public.review_work_comment(uuid,text,text) to authenticated;
create function public.comment_review_queue(queue_status text default 'pending', page_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin'; end if;
 return jsonb_build_object('count',(select count(*) from public.work_interactions where kind='comment' and moderation=queue_status), 'items',coalesce((select jsonb_agg(x) from (select i.id,i.body,i.note,i.moderation,s.title,p.alias from public.work_interactions i join public.submissions s on s.id=i.work_id join public.profiles p on p.id=i.actor_id where i.kind='comment' and i.moderation=queue_status order by i.created_at,i.id limit 10 offset greatest(0,least(coalesce(page_offset,0),1000000)))x),'[]'::jsonb));
end $$;
revoke all on function public.comment_review_queue(text,integer) from public,anon;
grant execute on function public.comment_review_queue(text,integer) to authenticated;

create function public.my_interaction_points() returns jsonb
language sql stable security definer set search_path='' as $$
with counts as (
 select s.id,s.title,date_trunc('month',(case when i.kind='comment' then i.approved_at else i.created_at end) at time zone 'Asia/Jakarta')::date as month_key,
 count(*) filter(where i.kind='view' and i.active) as views,
 count(*) filter(where i.kind='like' and i.active) as likes,
 count(*) filter(where i.kind='comment' and i.moderation='approved') as comments
 from public.submissions s join public.work_interactions i on i.work_id=s.id
 where s.user_id=auth.uid() and s.status='approved' and s.is_public and i.actor_id<>s.user_id and (i.kind<>'comment' or i.moderation='approved')
 group by s.id,s.title,3
), gross as (
 select *,least(2,views/100)+least(3,likes/10)+least(4,(comments/10)*2) as gross_points from counts
), net as (
 select *,least(gross_points,greatest(0,10-coalesce(sum(gross_points) over(partition by month_key order by id rows between unbounded preceding and 1 preceding),0))) as points from gross
)
select jsonb_build_object('total',coalesce((select sum(points) from net),0),'month_total',coalesce((select sum(points) from net where month_key=date_trunc('month',now() at time zone 'Asia/Jakarta')::date),0), 'items',coalesce((select jsonb_agg(x) from (select * from net order by month_key desc,id limit 30)x),'[]'::jsonb));
$$;
revoke all on function public.my_interaction_points() from public,anon;
grant execute on function public.my_interaction_points() to authenticated;
