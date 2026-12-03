-- Additive pilot media packages. Legacy text-only submissions remain readable.
alter table public.submissions drop constraint submissions_category_check;
alter table public.submissions add constraint submissions_category_check check(category in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai'));
alter table public.submissions add column work_package jsonb;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('bestari-private-works','bestari-private-works',false,5242880,array['image/jpeg']);

create table public.work_photos (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 submission_id uuid references public.submissions(id) on delete set null,
 path text not null unique,
 verified boolean not null default false,
 deleting boolean not null default false,
 width integer, height integer, bytes integer,
 created_at timestamptz not null default now()
);
grant all on public.work_photos to service_role;
create index work_photos_owner on public.work_photos(user_id,created_at);
create index work_photos_submission on public.work_photos(submission_id);
alter table public.work_photos enable row level security;
revoke all on public.work_photos from public,anon,authenticated;
grant select on public.work_photos to authenticated;
create policy photos_read_owner_admin on public.work_photos for select to authenticated
using(user_id=auth.uid() or (submission_id is not null and public.is_bestari_admin()));
-- No client INSERT/UPDATE/DELETE storage policy. Only the verified edge pipeline writes.
create policy bestari_private_photo_read on storage.objects for select to authenticated
using(bucket_id='bestari-private-works' and exists(select 1 from public.work_photos p where p.path=name and p.verified and (p.user_id=auth.uid() or (p.submission_id is not null and public.is_bestari_admin()))));

create function public.reserve_work_photo() returns public.work_photos
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); photo uuid:=gen_random_uuid(); result public.work_photos;
begin
 if actor is null or not exists(select 1 from public.profiles where id=actor) then raise exception 'Login diperlukan'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,725));
 if (select count(*) from public.work_photos where user_id=actor)>=24 then raise exception 'Kuota pilot 24 foto per akun tercapai. Hapus foto lepas atau hubungi admin.'; end if;
 insert into public.work_photos(id,user_id,path) values(photo,actor,actor::text||'/'||photo::text||'.jpg') returning * into result;
 return result;
end $$;
revoke all on function public.reserve_work_photo() from public,anon;
grant execute on function public.reserve_work_photo() to authenticated;

create function public.submit_work_package(package jsonb, revision_id uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result uuid; cat text:=package->>'category'; item jsonb; ids uuid[]:='{}'; photo_id uuid; photo public.work_photos; n integer; text_body text:=''; old_row public.submissions;
begin
 if actor is null then raise exception 'Login diperlukan'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,725));
 if jsonb_typeof(package) is distinct from 'object' or cat is null or cat not in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai') or package->>'original' is distinct from 'true' then raise exception 'Rubrik dan pernyataan orisinalitas wajib'; end if;
 if length(package::text)>200000 then raise exception 'Paket terlalu besar'; end if;
 if jsonb_typeof(package->'items') is distinct from 'array' then raise exception 'Daftar karya wajib'; end if;
 n:=jsonb_array_length(package->'items');
 if n>6 or n<(case cat when 'Puisi' then 3 when 'Visual Art' then 3 when 'Gambar Mewarnai' then 2 else 1 end) or (cat in ('Cerpen','Jurnalistik') and n<>1) then raise exception 'Jumlah judul tidak sesuai panduan (maksimal teknis 6)'; end if;
 if cat='Jurnalistik' and coalesce(package->>'news_type','') not in ('Straight News','Feature') then raise exception 'Pilih Straight News atau Feature'; end if;
 if cat in ('Visual Art','Gambar Mewarnai') and package->>'source_quality' is distinct from 'true' then raise exception 'Konfirmasi sumber JPG resolusi tinggi/300 dpi'; end if;
 if revision_id is not null then
  select * into old_row from public.submissions where id=revision_id for update;
  if old_row.id is null or old_row.user_id<>actor or old_row.status<>'rejected' or old_row.is_public then raise exception 'Revisi tidak diizinkan'; end if;
 end if;
 for item in select value from jsonb_array_elements(package->'items') loop
  if jsonb_typeof(item) is distinct from 'object' or length(trim(coalesce(item->>'title',''))) not between 1 and 160 then raise exception 'Judul wajib, maksimal 160 karakter'; end if;
  if cat in ('Visual Art','Gambar Mewarnai') then
   if length(trim(coalesce(item->>'size',''))) not between 1 and 100 or length(trim(coalesce(item->>'medium',''))) not between 1 and 100 or coalesce(item->>'year','') !~ '^[12][0-9]{3}$' or (item->>'year')::int>extract(year from now()) then raise exception 'Isi ukuran, media dan tahun pembuatan yang valid'; end if;
  else
   if length(trim(coalesce(item->>'text','')))=0 then raise exception 'Teks karya wajib'; end if;
   if cat='Jurnalistik' and char_length(trim(item->>'text'))>1000 then raise exception 'Jurnalistik maksimal 1.000 karakter termasuk spasi dan baris baru'; end if;
  end if;
  if jsonb_typeof(item->'photos') is distinct from 'array' or jsonb_array_length(item->'photos')<>(case when cat='Gambar Mewarnai' then 2 else 1 end) then raise exception 'Foto wajib: Before dan After untuk mewarnai, satu foto per karya lainnya'; end if;
  for photo_id in select value::uuid from jsonb_array_elements_text(item->'photos') loop
   if photo_id=any(ids) then raise exception 'Foto tidak boleh dipakai dua kali dalam paket'; end if;
   select * into photo from public.work_photos where id=photo_id for update;
   if photo.id is null or photo.user_id<>actor or not photo.verified or photo.deleting or (photo.submission_id is not null and photo.submission_id is distinct from revision_id) then raise exception 'Foto belum diverifikasi, bukan milik Anda, atau sudah digunakan'; end if;
   ids:=array_append(ids,photo_id);
  end loop;
  text_body:=text_body||case when text_body='' then '' else E'\n\n' end||trim(item->>'title')||E'\n'||case when cat in ('Visual Art','Gambar Mewarnai') then (item->>'size')||' · '||(item->>'medium')||' · '||(item->>'year') else trim(item->>'text') end;
 end loop;
 if revision_id is null then
  insert into public.submissions(user_id,category,title,content,work_package) values(actor,cat,trim(package->'items'->0->>'title'),text_body,package) returning id into result;
 else
  update public.submissions set category=cat,title=trim(package->'items'->0->>'title'),content=text_body,work_package=package,status='pending',is_public=false,published_at=null,reviewer_note=null,reviewer_id=null,reviewed_at=null where id=revision_id returning id into result;
  update public.work_photos set submission_id=null where submission_id=result and not(id=any(ids));
 end if;
 update public.work_photos set submission_id=result where id=any(ids);
 return result;
end $$;
revoke all on function public.submit_work_package(jsonb,uuid) from public,anon;
grant execute on function public.submit_work_package(jsonb,uuid) to authenticated;

-- Prevent legacy revision RPC from changing a structured package without its photos.
create or replace function public.resubmit_revision(work_id uuid,new_title text,new_content text,new_category text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if auth.uid() is null then raise exception 'Silakan masuk kembali.'; end if;
 update public.submissions set title=trim(new_title),content=trim(new_content),category=new_category,status='pending',is_public=false,published_at=null,reviewer_note=null,reviewer_id=null,reviewed_at=null
 where id=work_id and user_id=auth.uid() and status='rejected' and not is_public and work_package is null returning id into result;
 if result is null then raise exception 'Gunakan form paket untuk revisi karya foto, atau muat ulang status kiriman.'; end if;
 return result;
end $$;
