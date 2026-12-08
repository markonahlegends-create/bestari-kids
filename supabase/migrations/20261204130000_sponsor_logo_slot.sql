-- Separate, opt-in logo inventory; keep existing banner defaults unchanged.
alter table public.sponsor_slots drop constraint sponsor_placements;
alter table public.sponsor_slots add constraint sponsor_placements check(cardinality(placements) between 1 and 10 and placements <@ array['home_lead','home_sidebar','home_latest','gallery_top','gallery_sidebar','work_top','work_end','editorial_middle','editorial_end','sponsor_logos']);
alter table public.sponsor_slots add constraint sponsor_logo_image check(not ('sponsor_logos'=any(placements)) or (image_path is not null and image_path<>'' and cardinality(placements)=1));
