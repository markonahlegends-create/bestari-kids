begin;
do $$
declare actor uuid:=gen_random_uuid(); ids uuid[]; packet jsonb; w uuid; i integer; photo uuid;
begin
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values(actor,now(),'{"adult_test_confirmed":true}');
 for i in 1..18 loop photo:=gen_random_uuid();ids:=array_append(ids,photo);insert into public.work_photos(id,user_id,path,verified) values(photo,actor,actor::text||'/'||photo::text||'.jpg',true);end loop;
 packet:=jsonb_build_object('category','Komik','comic_type','Konvensional A4','original',true,'source_quality',true,'items',jsonb_build_array(jsonb_build_object('title','Komik QA','year','2026','photos',to_jsonb(ids[1:15]))));
 perform set_config('request.jwt.claim.sub',actor::text,true);execute 'set local role authenticated';w:=public.submit_work_package(packet);
 begin perform public.submit_work_package(jsonb_set(packet,'{items,0,photos}',to_jsonb(ids[1:16])));raise exception 'FAIL 16 pages';exception when raise_exception then if SQLERRM not like 'Lengkapi foto:%' then raise;end if;end;
 packet:=jsonb_build_object('category','Poster','original',true,'source_quality',true,'items',(select jsonb_agg(jsonb_build_object('title','Poster QA '||n,'year','2026','size','A4','medium','Cat air','photos',jsonb_build_array(ids[15+n]))) from generate_series(1,3)n));
 begin perform public.submit_work_package(jsonb_set(packet,'{items}',(packet->'items')||jsonb_build_array(packet->'items'->0)));raise exception 'FAIL 4 posters';exception when raise_exception then if SQLERRM not like 'Jumlah judul%' then raise;end if;end;
 execute 'reset role';update public.pilot_write_events set created_at=now()-interval '61 seconds' where user_id=actor;execute 'set local role authenticated';perform public.submit_work_package(packet);execute 'reset role';
end $$;
rollback;
