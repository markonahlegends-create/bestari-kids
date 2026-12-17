-- Existing home_lead/home_latest remain block 1, preserving campaigns and links.
alter table public.sponsor_slots drop constraint sponsor_placements;
alter table public.sponsor_slots add constraint sponsor_placements check(cardinality(placements) between 1 and 13 and placements <@ array['home_lead','home_lead_side','home_sidebar','home_latest','home_latest_2','home_latest_3','gallery_top','gallery_sidebar','work_top','work_end','editorial_middle','editorial_end','sponsor_logos']);
-- Enforce capacity on every write path, not just the dashboard RPC.
create function public.guard_home_ad_capacity() returns trigger language plpgsql security definer set search_path='' as $$
declare block_id text;
begin
 if new.active then
 perform pg_catalog.pg_advisory_xact_lock(98173420);
 foreach block_id in array array['home_lead','home_lead_side','home_latest','home_latest_2','home_latest_3'] loop
 if block_id=any(new.placements) and exists(select 1 from public.sponsor_slots s where s.id<>new.id and s.active and block_id=any(s.placements)) then
 raise exception 'Blok iklan % sudah terisi. Edit atau nonaktifkan materi aktif terlebih dahulu.',block_id;
 end if;
 end loop;
 end if;
 return new;
end $$;
revoke all on function public.guard_home_ad_capacity() from public,anon,authenticated;
create trigger sponsor_home_capacity before insert or update of active,placements on public.sponsor_slots for each row execute function public.guard_home_ad_capacity();
