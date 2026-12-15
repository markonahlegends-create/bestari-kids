-- Preserve legacy rubric support while adding the teacher editorial category.
alter table public.editorial_articles drop constraint editorial_rubric;
alter table public.editorial_articles add constraint editorial_rubric check(rubric in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster','Kabar Kreatif','Prestasi','Info Lomba','Karya Guru','Catatan budaya')) not valid;
alter table public.google_form_inbox drop constraint google_form_inbox_rubric_check;
alter table public.google_form_inbox add constraint google_form_inbox_rubric_check check(rubric in ('Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster','Karya Guru'));
create or replace function public.record_editorial_visit(session_key uuid,page_path text,source_kind text default 'langsung',device_kind text default 'desktop',heartbeat boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Jakarta')::date;
begin
 if session_key is null or page_path !~ '^(/|/redaksi|/kontak|/kerja-sama|/kirim-karya|/karya|/rubrik/(puisi|cerpen|jurnalistik|visual-art|gambar-mewarnai|komik|poster|kabar-kreatif|prestasi|info-lomba|karya-guru)|/(artikel|karya)/[0-9a-f-]{36})$' or length(page_path)>100 then return;end if;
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
