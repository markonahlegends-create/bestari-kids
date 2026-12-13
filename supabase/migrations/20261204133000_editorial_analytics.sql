-- First-party session analytics. No IP, contact, account ID, full referrer or persistent visitor ID.
create table public.editorial_visits(session_id uuid not null,path text not null,day date not null default (now() at time zone 'Asia/Jakarta')::date,source text not null,device text not null,started_at timestamptz not null default now(),last_seen timestamptz not null default now(),active_seconds integer not null default 0,primary key(session_id,path,day));
create index editorial_visits_date on public.editorial_visits(started_at);
alter table public.editorial_visits enable row level security;
revoke all on public.editorial_visits from anon,authenticated;
create function public.record_editorial_visit(session_key uuid,page_path text,source_kind text default 'langsung',device_kind text default 'desktop',heartbeat boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Jakarta')::date;
begin
 if session_key is null or page_path !~ '^(/|/redaksi|/kontak|/kerja-sama|/kirim-karya|/karya|/rubrik/(puisi|cerpen|jurnalistik|visual-art|gambar-mewarnai|komik|poster|kabar-kreatif|prestasi|info-lomba)|/(artikel|karya)/[0-9a-f-]{36})$' or length(page_path)>100 then return;end if;
 if page_path like '/artikel/%' and not exists(select 1 from public.magazine_articles where id::text=substring(page_path from 10)) then return;end if;
 if page_path like '/karya/%' and not exists(select 1 from public.published_works where id::text=substring(page_path from 8)) then return;end if;
 if source_kind not in ('langsung','internal','pencarian','sosial','rujukan') or device_kind not in ('ponsel','tablet','desktop') then return;end if;
 if heartbeat then
 update public.editorial_visits set active_seconds=least(1800,active_seconds+least(30,greatest(0,extract(epoch from now()-last_seen)::integer))),last_seen=now() where session_id=session_key and path=page_path and day=d and last_seen<=now()-interval '20 seconds';
 else
 if (select count(*) from public.editorial_visits where session_id=session_key and day=d)>=100 then return;end if;
 insert into public.editorial_visits(session_id,path,source,device) values(session_key,page_path,source_kind,device_kind) on conflict do nothing;
 end if;
 delete from public.editorial_visits where started_at<now()-interval '90 days';
end $$;
revoke all on function public.record_editorial_visit(uuid,text,text,text,boolean) from public;
grant execute on function public.record_editorial_visit(uuid,text,text,text,boolean) to anon,authenticated;
create function public.admin_editorial_analytics(period_days integer default 30) returns jsonb language plpgsql security definer set search_path='' as $$
declare n integer:=least(90,greatest(1,coalesce(period_days,30)));cut date; result jsonb;
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 cut:=(now() at time zone 'Asia/Jakarta')::date-n+1;
 select jsonb_build_object('days',n,'generated_at',now(),'since',cut,'totals',jsonb_build_object('views',count(*),'sessions',count(distinct session_id),'active_seconds',coalesce(round(avg(active_seconds)),0)),'compare',(select jsonb_build_object('views',count(*),'sessions',count(distinct session_id)) from public.editorial_visits where day>=cut-n and day<cut)) into result from public.editorial_visits where day>=cut;
 result:=result||jsonb_build_object(
 'daily',(select jsonb_agg(x order by x.day) from(select g::date as day,count(v.path) as views,count(distinct v.session_id) as sessions from generate_series(cut::timestamp,(now() at time zone 'Asia/Jakarta')::date::timestamp,'1 day')g left join public.editorial_visits v on v.day=g::date group by g)x),
 'sources',(select coalesce(jsonb_agg(x),'[]') from(select source as label,count(*) as value from public.editorial_visits where day>=cut group by source order by count(*) desc)x),
 'devices',(select coalesce(jsonb_agg(x),'[]') from(select device as label,count(*) as value from public.editorial_visits where day>=cut group by device order by count(*) desc)x),
 'hourly',(select jsonb_agg(x order by x.hour) from(select h as hour,count(v.path) as views from generate_series(0,23)h left join public.editorial_visits v on extract(hour from v.started_at at time zone 'Asia/Jakarta')=h and v.day>=cut group by h)x),
 'pages',(select coalesce(jsonb_agg(x),'[]') from(select path,count(*) as views,count(distinct session_id) as sessions from public.editorial_visits where day>=cut group by path order by count(*) desc,path limit 20)x),
 'articles',(select coalesce(jsonb_agg(x),'[]') from(select a.id,a.title,a.rubric,count(v.path) as views,coalesce(round(avg(v.active_seconds)),0) as active_seconds from public.magazine_articles a join public.editorial_visits v on v.path='/artikel/'||a.id::text and v.day>=cut group by a.id,a.title,a.rubric order by count(*) desc,a.title limit 20)x),
 'rubrics',(select coalesce(jsonb_agg(x),'[]') from(select rubric,count(*) as total,count(*) filter(where status='published') as published,count(*) filter(where status='draft') as drafts from public.editorial_articles group by rubric order by rubric)x),
 'publication',(select jsonb_build_object('total',count(*),'published',count(*) filter(where status='published'),'drafts',count(*) filter(where status='draft')) from public.editorial_articles),
 'started_at',(select min(started_at) from public.editorial_visits));
 return result;
end $$;
revoke all on function public.admin_editorial_analytics(integer) from public,anon;
grant execute on function public.admin_editorial_analytics(integer) to authenticated;
