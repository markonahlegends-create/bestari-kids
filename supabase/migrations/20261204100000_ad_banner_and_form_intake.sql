-- Additive migration. Existing text sponsors remain active in all named placements.
alter table public.sponsor_slots add column image_path text;
alter table public.sponsor_slots add column placements text[] not null default array['home_lead','home_sidebar','home_latest','gallery_top','gallery_sidebar','story_middle','story_end','work_top','work_end','editorial_middle','editorial_end'];
alter table public.sponsor_slots add constraint sponsor_image_path check(image_path is null or image_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
alter table public.sponsor_slots add constraint sponsor_placements check(cardinality(placements) between 1 and 11 and placements <@ array['home_lead','home_sidebar','home_latest','gallery_top','gallery_sidebar','story_middle','story_end','work_top','work_end','editorial_middle','editorial_end']);
create or replace view public.active_sponsors with(security_barrier=true) as select id,sponsor,title,body,link,image_path,placements from public.sponsor_slots where active;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('bestari-ad-banners','bestari-ad-banners',true,2097152,array['image/webp']) on conflict(id) do nothing;
create policy bestari_ad_admin_insert on storage.objects for insert to authenticated with check(bucket_id='bestari-ad-banners' and public.is_bestari_admin() and (storage.foldername(name))[1]=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
create policy bestari_ad_admin_read on storage.objects for select to authenticated using(bucket_id='bestari-ad-banners' and public.is_bestari_admin());
-- Public banner bytes are intentionally public. No participant/consent files use this bucket.
create function public.save_sponsor_banner(details jsonb,record_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;p text:=nullif(details->>'image_path','');slots text[];
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 select array_agg(distinct x) into slots from jsonb_array_elements_text(details->'placements') as t(x);
 if coalesce(cardinality(slots),0)=0 then raise exception 'Pilih minimal satu penempatan';end if;
 if p is not null and not exists(select 1 from storage.objects where bucket_id='bestari-ad-banners' and name=p) then raise exception 'Berkas banner belum tersimpan';end if;
 if record_id is null then insert into public.sponsor_slots(sponsor,title,body,link,active,image_path,placements) values(trim(details->>'sponsor'),trim(details->>'title'),trim(details->>'body'),details->>'link',coalesce((details->>'active')::boolean,false),p,slots) returning id into result;
 else update public.sponsor_slots set sponsor=trim(details->>'sponsor'),title=trim(details->>'title'),body=trim(details->>'body'),link=details->>'link',active=coalesce((details->>'active')::boolean,false),image_path=p,placements=slots where id=record_id returning id into result;end if;
 if result is null then raise exception 'Materi tidak ditemukan';end if;return result;
end $$;
revoke all on function public.save_sponsor_banner(jsonb,uuid) from public,anon;grant execute on function public.save_sponsor_banner(jsonb,uuid) to authenticated;
-- Public partnership intake, with private contact data and per-browser throttling.
alter table public.partnership_inquiries alter column owner_id drop not null;
alter table public.partnership_inquiries add column contact_name text;
alter table public.partnership_inquiries add column contact_email text;
alter table public.partnership_inquiries add column visitor_id uuid;
create function public.submit_public_partnership(organization text,contact_name text,contact_email text,message text,visitor_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if visitor_id is null or coalesce(length(trim(contact_name)),0) not between 2 and 120 or coalesce(length(contact_email),0) not between 3 and 254 or contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Nama dan email kontak dewasa wajib valid';end if;
 perform pg_advisory_xact_lock(hashtextextended(visitor_id::text,729));
 if exists(select 1 from public.partnership_inquiries i where i.visitor_id=$5 and i.created_at>now()-interval '60 seconds') or (select count(*) from public.partnership_inquiries i where i.visitor_id=$5 and i.created_at>now()-interval '24 hours')>=5 then raise exception 'Tunggu 60 detik. Maksimal 5 permintaan per browser per 24 jam.';end if;
 insert into public.partnership_inquiries(organization,contact_name,contact_email,message,visitor_id) values(trim(organization),trim(contact_name),lower(trim(contact_email)),trim(message),visitor_id) returning id into result;return result;
end $$;
create function public.admin_partnerships(page_offset integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 select jsonb_agg(x) into items from(select i.id,i.organization,i.contact_name,coalesce(i.contact_email,u.email) email,i.message,i.status,i.created_at from public.partnership_inquiries i left join auth.users u on u.id=i.owner_id order by i.created_at desc,i.id limit 10 offset greatest(0,least(page_offset,1000000)))x;
 return jsonb_build_object('items',coalesce(items,'[]'::jsonb),'count',(select count(*) from public.partnership_inquiries));
end $$;
revoke all on function public.submit_public_partnership(text,text,text,text,uuid),public.admin_partnerships(integer) from public;
grant execute on function public.submit_public_partnership(text,text,text,text,uuid) to anon,authenticated;
grant execute on function public.admin_partnerships(integer) to authenticated;
-- Google Forms bridge: private token-hashed configuration + private, idempotent inbox.
create table public.google_form_config(id boolean primary key default true check(id),form_url text not null,form_id text not null,token_hash text not null,updated_at timestamptz not null default now());
create table public.google_form_inbox(id uuid primary key default gen_random_uuid(),form_id text not null,response_id text not null,rubric text not null check(rubric in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster')),payload jsonb not null,status text not null default 'new' check(status in ('new','reviewing','needs_revision','approved','rejected')),note text not null default '',guardian_verified boolean not null default false,reviewer_id uuid references auth.users(id),received_at timestamptz not null default now(),reviewed_at timestamptz,unique(form_id,response_id));
alter table public.google_form_config enable row level security;alter table public.google_form_inbox enable row level security;
revoke all on public.google_form_config,public.google_form_inbox from public,anon,authenticated;
create view public.published_intake_settings with(security_barrier=true) as select form_url from public.google_form_config;
grant select on public.published_intake_settings to anon,authenticated;
create function public.configure_google_form(form_url text,form_id text) returns text language plpgsql security definer set search_path='' as $$
declare token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if length(form_url)>500 or form_url !~ '^https://docs\.google\.com/forms/d/[A-Za-z0-9_/-]+/viewform$' or form_id !~ '^[A-Za-z0-9_-]{10,150}$' then raise exception 'Gunakan tautan responden Google Form dan ID form yang valid';end if;
 insert into public.google_form_config(id,form_url,form_id,token_hash) values(true,form_url,form_id,encode(extensions.digest(token,'sha256'),'hex')) on conflict(id) do update set form_url=excluded.form_url,form_id=excluded.form_id,token_hash=excluded.token_hash,updated_at=now();return token;
end $$;
create function public.receive_google_form(shared_secret text,form_id text,response_id text,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;r text:=payload->>'rubric';
begin
 if not exists(select 1 from public.google_form_config c where c.id and c.form_id=$2 and c.token_hash=encode(extensions.digest(coalesce(shared_secret,''),'sha256'),'hex')) then raise exception 'Integrasi tidak valid';end if;
 if octet_length(payload::text)>200000 or length(response_id) not between 1 and 200 or coalesce(payload->>'adult_consent','')<>'true' or r not in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster') or r is null then raise exception 'Kiriman tidak lengkap atau terlalu besar';end if;
 insert into public.google_form_inbox(form_id,response_id,rubric,payload) values(form_id,response_id,r,payload) on conflict on constraint google_form_inbox_form_id_response_id_key do nothing returning id into result;
 if result is null then select i.id into result from public.google_form_inbox i where i.form_id=$2 and i.response_id=$3;end if;return result;
end $$;
create function public.admin_form_inbox(page_offset integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 select jsonb_agg(x) into items from(select * from public.google_form_inbox order by received_at desc,id limit 10 offset greatest(0,least(page_offset,1000000)))x;
 return jsonb_build_object('items',coalesce(items,'[]'::jsonb),'count',(select count(*) from public.google_form_inbox),'form_url',(select form_url from public.google_form_config),'form_id',(select form_id from public.google_form_config));
end $$;
create function public.review_form_submission(record_id uuid,new_status text,review_note text,guardian_verified boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if length(review_note)>2000 then raise exception 'Catatan maksimal 2.000 karakter';end if;
 if new_status='approved' and not coalesce(guardian_verified,false) then raise exception 'Verifikasi wali wajib sebelum menyetujui';end if;
 update public.google_form_inbox set status=new_status,note=review_note,guardian_verified=$4,reviewer_id=auth.uid(),reviewed_at=now() where id=record_id;
 if not found then raise exception 'Kiriman tidak ditemukan';end if;
end $$;
revoke all on function public.configure_google_form(text,text),public.receive_google_form(text,text,text,jsonb),public.admin_form_inbox(integer),public.review_form_submission(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.receive_google_form(text,text,text,jsonb) to anon,authenticated;
grant execute on function public.configure_google_form(text,text),public.admin_form_inbox(integer),public.review_form_submission(uuid,text,text,boolean) to authenticated;
