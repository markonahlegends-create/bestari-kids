-- Serialize document replacement with submitting/reviewing the corresponding application.
create function public.lock_consent_document() returns trigger language plpgsql security definer set search_path='' as $$
declare a public.participant_applications;
begin
 if new.bucket_id<>'bestari-private-consents' then return new;end if;
 select * into a from public.participant_applications where new.name=owner_id::text||'/'||id::text||'.pdf' for share;
 if a.id is null or a.status<>'draft' then raise exception 'Surat terkunci setelah pengajuan';end if;
 return new;
end $$;
revoke all on function public.lock_consent_document() from public,anon,authenticated;
create trigger bestari_consent_document_lock before insert or update on storage.objects for each row execute function public.lock_consent_document();
-- Keep the public projection minimal, but label comic pages in reading order.
create or replace view public.published_work_photos with (security_barrier=true) as
select s.id as work_id,p.id as photo_id,p.path,item.value->>'title' as title,
case when s.category='Komik' then 'Halaman '||pic.ordinality::text when s.category='Gambar Mewarnai' then case when pic.ordinality=1 then 'Before' else 'After' end else 'Ilustrasi karya' end as label,
item.ordinality::integer as item_order,pic.ordinality::integer as photo_order
from public.submissions s cross join lateral jsonb_array_elements(s.work_package->'items') with ordinality item(value,ordinality) cross join lateral jsonb_array_elements_text(item.value->'photos') with ordinality pic(value,ordinality)
join public.work_photos p on p.id::text=pic.value and p.submission_id=s.id and p.user_id=s.user_id
where s.status='approved' and s.is_public and p.verified and not p.deleting;
