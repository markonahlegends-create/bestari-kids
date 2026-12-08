update public.sponsor_slots set placements=(select array_agg(distinct case p when 'story_middle' then 'editorial_middle' when 'story_end' then 'editorial_end' else p end) from unnest(placements)p);
alter table public.sponsor_slots alter column placements set default array['home_lead','home_sidebar','home_latest','gallery_top','gallery_sidebar','work_top','work_end','editorial_middle','editorial_end'];
alter table public.sponsor_slots drop constraint sponsor_placements;
alter table public.sponsor_slots add constraint sponsor_placements check(cardinality(placements) between 1 and 9 and placements <@ array['home_lead','home_sidebar','home_latest','gallery_top','gallery_sidebar','work_top','work_end','editorial_middle','editorial_end']);
