-- Only these deployed reference assets may bypass the Storage-object check.
create or replace function public.save_sponsor_banner(details jsonb,record_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;p text:=nullif(details->>'image_path','');slots text[];
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 select array_agg(distinct x) into slots from jsonb_array_elements_text(details->'placements') as t(x);
 if coalesce(cardinality(slots),0)=0 then raise exception 'Pilih minimal satu penempatan';end if;
 if p is not null and not(p=any(array['/ads/swara-billboard.webp','/ads/swara-halfpage.webp','/ads/swara-square.webp','/ads/swara-compact.webp'])) and not exists(select 1 from storage.objects where bucket_id='bestari-ad-banners' and name=p) then raise exception 'Berkas banner belum tersimpan';end if;
 if record_id is null then insert into public.sponsor_slots(sponsor,title,body,link,active,image_path,placements) values(trim(details->>'sponsor'),trim(details->>'title'),trim(details->>'body'),details->>'link',coalesce((details->>'active')::boolean,false),p,slots) returning id into result;
 else update public.sponsor_slots set sponsor=trim(details->>'sponsor'),title=trim(details->>'title'),body=trim(details->>'body'),link=details->>'link',active=coalesce((details->>'active')::boolean,false),image_path=p,placements=slots where id=record_id returning id into result;end if;
 if result is null then raise exception 'Materi tidak ditemukan';end if;return result;
end $$;
