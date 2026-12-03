-- A poetry packet needs one illustration; extra illustrations on later titles are optional.
do $$
declare definition text;
begin
 select pg_get_functiondef('public.submit_work_package(jsonb,uuid)'::regprocedure) into definition;
 definition:=replace(definition,'n integer; text_body','n integer; item_index integer:=0; text_body');
 definition:=replace(definition,'for item in select value from jsonb_array_elements(package->''items'') loop','for item in select value from jsonb_array_elements(package->''items'') loop'||E'\n item_index:=item_index+1;');
 definition:=replace(definition,'jsonb_array_length(item->''photos'')<>(case when cat=''Gambar Mewarnai'' then 2 else 1 end)','(case when cat=''Puisi'' and item_index>1 then jsonb_array_length(item->''photos'') not between 0 and 1 else jsonb_array_length(item->''photos'')<>(case when cat=''Gambar Mewarnai'' then 2 else 1 end) end)');
 execute definition;
end $$;
alter table public.submissions add constraint visual_requires_package check(category not in ('Visual Art','Gambar Mewarnai') or work_package is not null);
