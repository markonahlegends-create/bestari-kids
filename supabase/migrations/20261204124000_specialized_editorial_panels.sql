alter table public.editorial_articles add column contest jsonb not null default '{}'::jsonb check(jsonb_typeof(contest)='object');
create or replace view public.magazine_articles with(security_barrier=true) as select id,title,rubric,body,excerpt,author_alias,cover,pages,sections,sort_order,updated_at,contest from public.editorial_articles where status='published';
create or replace function public.manage_magazine(action text,details jsonb default '{}',record_id uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare result uuid; ss text[]; pp text[]; c text:=coalesce(details->>'cover','');
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if action='list' then return (select coalesce(jsonb_agg(x),'[]') from(select * from public.editorial_articles order by updated_at desc,id)x);end if;
 if action='delete' then delete from public.editorial_articles where id=record_id returning id into result; if result is null then raise exception 'Artikel tidak ditemukan';end if;return to_jsonb(result);end if;
 if action<>'save' then raise exception 'Aksi tidak valid';end if;

 if details->>'rubric'='Info Lomba' and details->>'status'='published' then
 if coalesce(details->'contest'->>'organizer','')='' or coalesce(details->'contest'->>'eligibility','')='' or coalesce(details->'contest'->>'url','') !~ '^https://[^[:space:]]+$' or coalesce(details->'contest'->>'deadline','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(details->'contest'->>'registration_status','') not in ('open','upcoming','closed','archive') then raise exception 'Lengkapi penyelenggara, peserta, sumber HTTPS, tenggat dan status lomba'; end if;
 perform (details->'contest'->>'deadline')::date;
 end if;
 select coalesce(array_agg(x),'{}') into ss from jsonb_array_elements_text(coalesce(details->'sections','[]'))t(x);
 select coalesce(array_agg(x),'{}') into pp from jsonb_array_elements_text(coalesce(details->'pages','[]'))t(x);
 if cardinality(pp)>30 then raise exception 'Maksimal 30 halaman';end if;
 if exists(select 1 from unnest(array_append(pp,c)) p where p<>'' and p !~ '^/editorial/[a-z0-9-]+\.webp$' and not exists(select 1 from storage.objects where bucket_id='bestari-editorial-media' and name=p)) then raise exception 'Gambar belum tersimpan';end if;
 if details->>'status'='published' and details->>'rubric'='Komik' and cardinality(pp)=0 then raise exception 'Komik perlu minimal satu halaman';end if;
 if details->>'status'='published' and nullif(details->>'source_inbox_id','') is not null and not exists(select 1 from public.google_form_inbox where id=(details->>'source_inbox_id')::uuid and status='approved' and guardian_verified) then raise exception 'Review bahan dan verifikasi wali dahulu';end if;
 if record_id is null then insert into public.editorial_articles(title,rubric,body) values(trim(details->>'title'),details->>'rubric',details->>'body') returning id into result;else result:=record_id;end if;
 update public.editorial_articles set title=trim(details->>'title'),rubric=details->>'rubric',body=details->>'body',status=details->>'status',excerpt=coalesce(details->>'excerpt',''),author_alias=coalesce(nullif(trim(details->>'author_alias'),''),'Redaksi Bestari Kids'),contest=case when details->>'rubric'='Info Lomba' then coalesce(details->'contest','{}') else '{}'::jsonb end,cover=c,pages=pp,sections=ss,sort_order=coalesce((details->>'sort_order')::integer,0),source_inbox_id=nullif(details->>'source_inbox_id','')::uuid,updated_at=now() where id=result;
 if not found then raise exception 'Artikel tidak ditemukan';end if;return to_jsonb(result);
end $$;
