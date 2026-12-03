create table public.editorial_articles(id uuid primary key default gen_random_uuid(),title text not null check(length(trim(title)) between 1 and 160),rubric text not null check(length(trim(rubric)) between 1 and 80),body text not null check(length(trim(body)) between 1 and 50000),status text not null default 'draft' check(status in ('draft','published')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.sponsor_slots(id uuid primary key default gen_random_uuid(),sponsor text not null check(length(trim(sponsor)) between 1 and 120),title text not null check(length(trim(title)) between 1 and 160),body text not null check(length(trim(body)) between 1 and 500),link text not null check(link ~ '^https://[^[:space:]]{1,2000}$'),active boolean not null default false,created_at timestamptz not null default now());
create table public.partnership_inquiries(id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id),organization text not null check(length(trim(organization)) between 1 and 160),message text not null check(length(trim(message)) between 20 and 3000),status text not null default 'new' check(status in ('new','contacted','closed')),created_at timestamptz not null default now());
alter table public.editorial_articles enable row level security;alter table public.sponsor_slots enable row level security;alter table public.partnership_inquiries enable row level security;
revoke all on public.editorial_articles,public.sponsor_slots,public.partnership_inquiries from public,anon,authenticated;
create view public.published_editorial with(security_barrier=true) as select id,title,rubric,body,updated_at from public.editorial_articles where status='published';
create view public.active_sponsors with(security_barrier=true) as select id,sponsor,title,body,link from public.sponsor_slots where active;
grant select on public.published_editorial,public.active_sponsors to anon,authenticated;
create function public.send_partnership(organization text,message text) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and raw_user_meta_data->>'adult_test_confirmed'='true') then raise exception 'Masuk dengan akun dewasa terverifikasi';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,728));
 if (select count(*) from public.partnership_inquiries where owner_id=auth.uid() and created_at>now()-interval '24 hours')>=5 or exists(select 1 from public.partnership_inquiries where owner_id=auth.uid() and created_at>now()-interval '60 seconds') then raise exception 'Tunggu 60 detik. Maksimal 5 permintaan per 24 jam.';end if;
 insert into public.partnership_inquiries(owner_id,organization,message) values(auth.uid(),trim(organization),trim(message)) returning id into result;return result;
end $$;
create function public.admin_workspace(section text, search_text text default '',page_offset integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare entries jsonb;total bigint;off_n integer:=greatest(0,least(coalesce(page_offset,0),1000000));
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if section='users' then
 select count(*) into total from public.profiles where strpos(lower(alias),lower(coalesce(search_text,'')))>0;
 select jsonb_agg(x) into entries from(select id,alias,role,account_type,created_at from public.profiles where strpos(lower(alias),lower(coalesce(search_text,'')))>0 order by created_at desc,id limit 10 offset off_n)x;
 elsif section='editorial' then
 select count(*) into total from public.editorial_articles where strpos(lower(title),lower(coalesce(search_text,'')))>0;
 select jsonb_agg(x) into entries from(select * from public.editorial_articles where strpos(lower(title),lower(coalesce(search_text,'')))>0 order by created_at desc,id limit 10 offset off_n)x;
 elsif section='ads' then
 select count(*) into total from public.sponsor_slots;
 select jsonb_agg(x) into entries from(select * from public.sponsor_slots order by created_at desc,id limit 10 offset off_n)x;
 elsif section='inquiries' then
 select count(*) into total from public.partnership_inquiries;
 select jsonb_agg(x) into entries from(select i.id,i.organization,i.message,i.status,i.created_at,u.email from public.partnership_inquiries i join auth.users u on u.id=i.owner_id order by i.created_at desc,i.id limit 10 offset off_n)x;
 elsif section='stats' then
 return jsonb_build_object('users',(select count(*) from public.profiles),'works',(select count(*) from public.submissions),'public_works',(select count(*) from public.submissions where status='approved' and is_public),'verified_daily_views',(select count(*) from public.work_interactions where kind='view' and active),'active_likes',(select count(*) from public.work_interactions where kind='like' and active),'approved_comments',(select count(*) from public.work_interactions where kind='comment' and moderation='approved'),'pending_participants',(select count(*) from public.participant_applications where status='pending'),'inquiries',(select count(*) from public.partnership_inquiries),'active_ads',(select count(*) from public.sponsor_slots where active));
 else raise exception 'Bagian tidak valid';end if;
 return jsonb_build_object('count',total,'items',coalesce(entries,'[]'::jsonb));
end $$;
create function public.save_admin_content(section text,details jsonb,record_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if section='editorial' then
 if record_id is null then insert into public.editorial_articles(title,rubric,body,status) values(trim(details->>'title'),trim(details->>'rubric'),trim(details->>'body'),details->>'status') returning id into result;
 else update public.editorial_articles set title=trim(details->>'title'),rubric=trim(details->>'rubric'),body=trim(details->>'body'),status=details->>'status',updated_at=now() where id=record_id returning id into result;end if;
 elsif section='ads' then
 if record_id is null then insert into public.sponsor_slots(sponsor,title,body,link,active) values(trim(details->>'sponsor'),trim(details->>'title'),trim(details->>'body'),details->>'link',coalesce((details->>'active')::boolean,false)) returning id into result;
 else update public.sponsor_slots set sponsor=trim(details->>'sponsor'),title=trim(details->>'title'),body=trim(details->>'body'),link=details->>'link',active=coalesce((details->>'active')::boolean,false) where id=record_id returning id into result;end if;
 elsif section='inquiries' then update public.partnership_inquiries set status=details->>'status' where id=record_id returning id into result;
 else raise exception 'Bagian tidak dapat diubah';end if;
 if result is null then raise exception 'Data tidak ditemukan';end if;return result;
end $$;
revoke all on function public.send_partnership(text,text),public.admin_workspace(text,text,integer),public.save_admin_content(text,jsonb,uuid) from public,anon;
grant execute on function public.send_partnership(text,text),public.admin_workspace(text,text,integer),public.save_admin_content(text,jsonb,uuid) to authenticated;
