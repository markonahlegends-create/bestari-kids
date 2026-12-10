alter table public.sponsor_slots drop constraint sponsor_image_path;
alter table public.sponsor_slots add constraint sponsor_image_path check(image_path is null or image_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$' or image_path=any(array['/ads/swara-billboard.webp','/ads/swara-halfpage.webp','/ads/swara-square.webp','/ads/swara-compact.webp']));
