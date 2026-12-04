alter table public.work_interactions alter column actor_id drop not null;
alter table public.work_interactions add column visitor_id uuid;
alter table public.work_interactions add constraint interaction_identity check ((actor_id is not null)::int+(visitor_id is not null)::int=1);
create unique index visitor_daily_view on public.work_interactions(work_id,visitor_id,day_key) where kind='view';
create unique index visitor_reaction on public.work_interactions(work_id,visitor_id,kind) where kind in ('like','comment');
create function public.reader_interact(target uuid,visitor uuid,action text,message text default '') returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if visitor is null or action is null or action not in ('view_start','view_finish','like','unlike','comment') then raise exception 'Permintaan tidak valid';end if;
 perform pg_advisory_xact_lock(hashtextextended(visitor::text,727));
 perform 1 from public.submissions where id=target and status='approved' and is_public for share;
 if not found then raise exception 'Karya tidak tersedia';end if;
 if action='view_start' then
 if (select count(*) from public.work_interactions where visitor_id=visitor and created_at>now()-interval '1 day')>=200 then raise exception 'Batas interaksi harian tercapai';end if;
 insert into public.work_interactions(work_id,visitor_id,kind) values(target,visitor,'view') on conflict do nothing;
 elsif action='view_finish' then update public.work_interactions set active=true where work_id=target and visitor_id=visitor and kind='view' and day_key=(now() at time zone 'Asia/Jakarta')::date and created_at<=clock_timestamp()-interval '20 seconds';
 elsif action in ('like','unlike') then
 if (select count(*) from public.work_interactions where visitor_id=visitor and created_at>now()-interval '1 day')>=200 then raise exception 'Batas interaksi harian tercapai';end if;
 insert into public.work_interactions(work_id,visitor_id,kind,active) values(target,visitor,'like',action='like') on conflict(work_id,visitor_id,kind) where kind in ('like','comment') do update set active=excluded.active;
 else
 if message is null or length(trim(message)) not between 20 and 2000 or cardinality(regexp_split_to_array(trim(message),E'\\s+'))<8 then raise exception 'Komentar minimal 8 kata, 20–2.000 karakter';end if;
 if exists(select 1 from public.work_interactions where visitor_id=visitor and kind='comment' and created_at>now()-interval '60 seconds') or (select count(*) from public.work_interactions where visitor_id=visitor and kind='comment' and created_at>now()-interval '1 day')>=10 then raise exception 'Tunggu 60 detik; maksimal 10 komentar/hari';end if;
 if exists(select 1 from public.work_interactions where visitor_id=visitor and work_id=target and kind='comment') then raise exception 'Komentar untuk karya ini sudah diterima';end if;
 insert into public.work_interactions(work_id,visitor_id,kind,body) values(target,visitor,'comment',trim(message));
 end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.reader_interact(uuid,uuid,text,text) from public;
grant execute on function public.reader_interact(uuid,uuid,text,text) to anon,authenticated;
create function public.reader_status(target uuid,visitor uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('liked',exists(select 1 from public.work_interactions where work_id=target and visitor_id=visitor and kind='like' and active),'commented',exists(select 1 from public.work_interactions where work_id=target and visitor_id=visitor and kind='comment')) where exists(select 1 from public.submissions where id=target and status='approved' and is_public);
$$;
revoke all on function public.reader_status(uuid,uuid) from public;
grant execute on function public.reader_status(uuid,uuid) to anon,authenticated;
do $$ declare f text; n text; begin
 foreach n in array array['public.read_work_interactions(uuid,integer)','public.comment_review_queue(text,integer)'] loop
 f:=pg_get_functiondef(n::regprocedure);f:=replace(f,'join public.profiles p on p.id=i.actor_id','left join public.profiles p on p.id=i.actor_id');f:=replace(f,'p.alias', E'coalesce(p.alias,\'Pembaca\') as alias');execute f;
 end loop;
 f:=pg_get_functiondef('public.my_interaction_points()'::regprocedure);f:=replace(f,'i.actor_id<>s.user_id','(i.actor_id is null or i.actor_id<>s.user_id)');execute f;
end $$;
