alter table public.editorial_articles add column excerpt text not null default '' check(length(excerpt)<=500), add column author_alias text not null default 'Redaksi Bestari Kids' check(length(author_alias) between 1 and 120), add column cover text not null default '', add column pages text[] not null default '{}', add column sections text[] not null default '{}', add column sort_order integer not null default 0, add column guardian_verified boolean not null default false, add column source_inbox_id uuid references public.google_form_inbox(id);
alter table public.editorial_articles add constraint editorial_rubric check(rubric in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster','Kabar Kreatif','Prestasi','Info Lomba','Catatan budaya')) not valid;
alter table public.editorial_articles add constraint editorial_sections check(sections <@ array['Cerita Utama','Cerita Pilihan','Pilihan Redaksi','Jelajah Bacaan','Cerita Budaya','Banner Bawah']);
create view public.magazine_articles with(security_barrier=true) as select id,title,rubric,body,excerpt,author_alias,cover,pages,sections,sort_order,updated_at from public.editorial_articles where status='published';
grant select on public.magazine_articles to anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('bestari-editorial-media','bestari-editorial-media',true,5242880,array['image/webp']) on conflict(id) do nothing;
create policy editorial_admin_upload on storage.objects for insert to authenticated with check(bucket_id='bestari-editorial-media' and public.is_bestari_admin() and (storage.foldername(name))[1]=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
create function public.manage_magazine(action text,details jsonb default '{}',record_id uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare result uuid; ss text[]; pp text[]; c text:=coalesce(details->>'cover','');
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if action='list' then return (select coalesce(jsonb_agg(x),'[]') from(select * from public.editorial_articles order by updated_at desc,id)x);end if;
 if action='delete' then delete from public.editorial_articles where id=record_id returning id into result; if result is null then raise exception 'Artikel tidak ditemukan';end if;return to_jsonb(result);end if;
 if action<>'save' then raise exception 'Aksi tidak valid';end if;
 select coalesce(array_agg(x),'{}') into ss from jsonb_array_elements_text(coalesce(details->'sections','[]'))t(x);
 select coalesce(array_agg(x),'{}') into pp from jsonb_array_elements_text(coalesce(details->'pages','[]'))t(x);
 if cardinality(pp)>30 then raise exception 'Maksimal 30 halaman';end if;
 if exists(select 1 from unnest(array_append(pp,c)) p where p<>'' and p !~ '^/editorial/[a-z0-9-]+\.webp$' and not exists(select 1 from storage.objects where bucket_id='bestari-editorial-media' and name=p)) then raise exception 'Gambar belum tersimpan';end if;
 if details->>'status'='published' and details->>'rubric'='Komik' and cardinality(pp)=0 then raise exception 'Komik perlu minimal satu halaman';end if;
 if details->>'status'='published' and nullif(details->>'source_inbox_id','') is not null and not exists(select 1 from public.google_form_inbox where id=(details->>'source_inbox_id')::uuid and status='approved' and guardian_verified) then raise exception 'Review bahan dan verifikasi wali dahulu';end if;
 if record_id is null then insert into public.editorial_articles(title,rubric,body) values(trim(details->>'title'),details->>'rubric',details->>'body') returning id into result;else result:=record_id;end if;
 update public.editorial_articles set title=trim(details->>'title'),rubric=details->>'rubric',body=details->>'body',status=details->>'status',excerpt=coalesce(details->>'excerpt',''),author_alias=coalesce(nullif(trim(details->>'author_alias'),''),'Redaksi Bestari Kids'),cover=c,pages=pp,sections=ss,sort_order=coalesce((details->>'sort_order')::integer,0),source_inbox_id=nullif(details->>'source_inbox_id','')::uuid,updated_at=now() where id=result;
 if not found then raise exception 'Artikel tidak ditemukan';end if;return to_jsonb(result);
end $$;
revoke all on function public.manage_magazine(text,jsonb,uuid) from public,anon;grant execute on function public.manage_magazine(text,jsonb,uuid) to authenticated;
-- Retire participant writes at database level, not only the navigation.
DO $$ declare f record; begin for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('save_work_package','submit_work_package','resubmit_revision','save_submission','submit_submission') loop execute format('revoke execute on function %s from public,anon,authenticated',f.sig);end loop;end $$;
create policy participant_writes_retired_insert on public.submissions as restrictive for insert to authenticated with check(public.is_bestari_admin());
create policy participant_writes_retired_update on public.submissions as restrictive for update to authenticated using(public.is_bestari_admin()) with check(public.is_bestari_admin());
create policy participant_writes_retired_delete on public.submissions as restrictive for delete to authenticated using(public.is_bestari_admin());
