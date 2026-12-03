-- Curated public projection only; raw submissions/profiles/photo rows remain private.
create view public.published_work_photos with (security_barrier=true) as
select s.id as work_id, p.id as photo_id, p.path,
 item.value->>'title' as title,
 case when s.category='Gambar Mewarnai' then case when pic.ordinality=1 then 'Before' else 'After' end else 'Ilustrasi karya' end as label,
 item.ordinality::integer as item_order, pic.ordinality::integer as photo_order
from public.submissions s
cross join lateral jsonb_array_elements(s.work_package->'items') with ordinality item(value,ordinality)
cross join lateral jsonb_array_elements_text(item.value->'photos') with ordinality pic(value,ordinality)
join public.work_photos p on p.id::text=pic.value and p.submission_id=s.id and p.user_id=s.user_id
where s.status='approved' and s.is_public and p.verified and not p.deleting;
revoke all on public.published_work_photos from public;
grant select on public.published_work_photos to anon,authenticated;
create policy bestari_curated_public_photo_read on storage.objects for select to anon,authenticated
using(bucket_id='bestari-private-works' and exists(select 1 from public.published_work_photos p where p.path=name));
-- Bucket stays private. Withdrawing a work revokes future Storage reads (no signed URLs).
