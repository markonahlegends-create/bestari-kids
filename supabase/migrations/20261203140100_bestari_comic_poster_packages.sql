alter table public.submissions drop constraint submissions_category_check;
alter table public.submissions add constraint submissions_category_check check(category in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster'));
alter table public.submissions drop constraint visual_requires_package;
alter table public.submissions add constraint visual_requires_package check(category not in ('Visual Art','Gambar Mewarnai','Komik','Poster') or work_package is not null);
create or replace function public.submit_work_package(package jsonb, revision_id uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result uuid; cat text:=package->>'category'; item jsonb; ids uuid[]:='{}'; photo_id uuid; photo public.work_photos; n integer; item_index integer:=0; text_body text:=''; old_row public.submissions;
begin
 if actor is null then raise exception 'Login diperlukan'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,725));
 if jsonb_typeof(package) is distinct from 'object' or cat is null or cat not in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster') or package->>'original' is distinct from 'true' then raise exception 'Rubrik dan pernyataan orisinalitas wajib'; end if;
 if length(package::text)>200000 then raise exception 'Paket terlalu besar'; end if;
 if jsonb_typeof(package->'items') is distinct from 'array' then raise exception 'Daftar karya wajib'; end if;
 n:=jsonb_array_length(package->'items');
 if n>6 or n<(case cat when 'Puisi' then 3 when 'Visual Art' then 3 when 'Gambar Mewarnai' then 2 else 1 end) or (cat in ('Cerpen','Jurnalistik','Komik') and n<>1) or (cat='Poster' and n>3) then raise exception 'Jumlah judul tidak sesuai panduan (maksimal teknis 6)'; end if;
 if cat='Jurnalistik' and coalesce(package->>'news_type','') not in ('Straight News','Feature') then raise exception 'Pilih Straight News atau Feature'; end if;
 if cat in ('Visual Art','Gambar Mewarnai','Poster','Komik') and package->>'source_quality' is distinct from 'true' then raise exception 'Konfirmasi sumber JPG resolusi tinggi/300 dpi'; end if;
 if revision_id is not null then
  select * into old_row from public.submissions where id=revision_id for update;
  if old_row.id is null or old_row.user_id<>actor or old_row.status<>'rejected' or old_row.is_public then raise exception 'Revisi tidak diizinkan'; end if;
 end if;
 if cat='Komik' and coalesce(package->>'comic_type','') not in ('Konvensional A4','Carousel') then raise exception 'Pilih jenis komik'; end if;
 for item in select value from jsonb_array_elements(package->'items') loop
 item_index:=item_index+1;
  if jsonb_typeof(item) is distinct from 'object' or length(trim(coalesce(item->>'title',''))) not between 1 and 160 then raise exception 'Judul wajib, maksimal 160 karakter'; end if;
  if cat in ('Visual Art','Gambar Mewarnai','Poster','Komik') then
   if (cat<>'Komik' and (length(trim(coalesce(item->>'size',''))) not between 1 and 100 or length(trim(coalesce(item->>'medium',''))) not between 1 and 100)) or coalesce(item->>'year','') !~ '^[12][0-9]{3}$' or (item->>'year')::int>extract(year from now()) then raise exception 'Isi ukuran, media dan tahun pembuatan yang valid'; end if;
  else
   if length(trim(coalesce(item->>'text','')))=0 then raise exception 'Teks karya wajib'; end if;
   if cat='Jurnalistik' and char_length(trim(item->>'text'))>1000 then raise exception 'Jurnalistik maksimal 1.000 karakter termasuk spasi dan baris baru'; end if;
  end if;
  if jsonb_typeof(item->'photos') is distinct from 'array' or (case when cat='Komik' then jsonb_array_length(item->'photos') not between 1 and 15 when cat='Puisi' and item_index>1 then jsonb_array_length(item->'photos') not between 0 and 1 else jsonb_array_length(item->'photos')<>(case when cat='Gambar Mewarnai' then 2 else 1 end) end) then raise exception 'Lengkapi foto: komik 1–15 halaman; mewarnai Before/After; rubrik lain satu ilustrasi (puisi lanjutan opsional)'; end if;
  for photo_id in select value::uuid from jsonb_array_elements_text(item->'photos') loop
   if photo_id=any(ids) then raise exception 'Foto tidak boleh dipakai dua kali dalam paket'; end if;
   select * into photo from public.work_photos where id=photo_id for update;
   if photo.id is null or photo.user_id<>actor or not photo.verified or photo.deleting or (photo.submission_id is not null and photo.submission_id is distinct from revision_id) then raise exception 'Foto belum diverifikasi, bukan milik Anda, atau sudah digunakan'; end if;
   ids:=array_append(ids,photo_id);
  end loop;
  text_body:=text_body||case when text_body='' then '' else E'\n\n' end||trim(item->>'title')||E'\n'||case when cat in ('Visual Art','Gambar Mewarnai','Poster','Komik') then case when cat='Komik' then (package->>'comic_type')||' · '||(item->>'year') else (item->>'size')||' · '||(item->>'medium')||' · '||(item->>'year') end else trim(item->>'text') end;
 end loop;
 if revision_id is null then
  insert into public.submissions(user_id,category,title,content,work_package,participant_id) values(actor,cat,trim(package->'items'->0->>'title'),text_body,package,nullif(package->>'participant_id','')::uuid) returning id into result;
 else
  update public.submissions set participant_id=nullif(package->>'participant_id','')::uuid,category=cat,title=trim(package->'items'->0->>'title'),content=text_body,work_package=package,status='pending',is_public=false,published_at=null,reviewer_note=null,reviewer_id=null,reviewed_at=null where id=revision_id returning id into result;
  update public.work_photos set submission_id=null where submission_id=result and not(id=any(ids));
 end if;
 update public.work_photos set submission_id=result where id=any(ids);
 return result;
end $$;
revoke all on function public.submit_work_package(jsonb,uuid) from public,anon;
grant execute on function public.submit_work_package(jsonb,uuid) to authenticated;

