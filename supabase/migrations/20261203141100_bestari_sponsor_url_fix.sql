-- PostgreSQL bounded regex repetitions are limited; enforce URL length separately.
alter table public.sponsor_slots drop constraint sponsor_slots_link_check;
alter table public.sponsor_slots add constraint sponsor_slots_link_check check(length(link) between 9 and 2000 and link ~ '^https://[^[:space:]]+$');
