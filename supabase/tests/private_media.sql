-- Fictional fixtures only, rolled back. No object bytes written by this SQL test.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); p public.work_photos; q public.work_photos; w uuid; packet jsonb; n integer;
begin
 insert into auth.users(id,raw_user_meta_data) values(a,'{"adult_test_confirmed":true}'),(b,'{"adult_test_confirmed":true}');
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
 select * into p from public.reserve_work_photo();
 packet:=jsonb_build_object('category','Jurnalistik','news_type','Feature','original',true,'items',jsonb_build_array(jsonb_build_object('title','Fictional media QA','text','A B','photos',jsonb_build_array(p.id))));
 begin perform public.submit_work_package(packet); raise exception 'FAIL unverified'; exception when raise_exception then if SQLERRM not like 'Foto belum diverifikasi%' then raise; end if; end;
 begin update public.work_photos set verified=true where id=p.id; raise exception 'FAIL direct verify'; exception when insufficient_privilege then null; end;
 execute 'reset role'; update public.work_photos set verified=true,width=800,height=800,bytes=50000 where id=p.id;
 perform set_config('request.jwt.claim.sub',b::text,true); execute 'set local role authenticated';
 select count(*) into n from public.work_photos where id=p.id; if n<>0 then raise exception 'FAIL cross-owner read'; end if;
 begin perform public.submit_work_package(packet); raise exception 'FAIL cross-owner attach'; exception when raise_exception then if SQLERRM not like 'Foto belum diverifikasi%' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 begin perform public.submit_work_package(jsonb_set(packet,'{items,0,text}',to_jsonb(repeat('A',1001)))); raise exception 'FAIL length'; exception when raise_exception then if SQLERRM not like 'Jurnalistik maksimal%' then raise; end if; end;
 w:=public.submit_work_package(packet);
 begin perform public.submit_work_package(packet); raise exception 'FAIL reuse'; exception when raise_exception then if SQLERRM not like 'Foto belum diverifikasi%' then raise; end if; end;
 execute 'reset role';
 if not exists(select 1 from public.submissions where id=w and status='pending' and not is_public and work_package is not null) then raise exception 'FAIL pending'; end if;
 update public.submissions set status='rejected' where id=w;
 update public.pilot_write_events set created_at=now()-interval '61 seconds' where user_id=a;
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
 begin perform public.resubmit_revision(w,'Bypass','Fictional','Cerpen'); raise exception 'FAIL legacy bypass'; exception when raise_exception then if SQLERRM not like 'Gunakan form paket%' then raise; end if; end;
 perform public.submit_work_package(packet,w);
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',b::text,true); execute 'set local role authenticated';
 select * into q from public.reserve_work_photo();
 execute 'reset role'; update public.work_photos set verified=true,width=800,height=800,bytes=50000 where id=q.id;
 packet:=jsonb_build_object('category','Puisi','original',true,'items',jsonb_build_array(jsonb_build_object('title','Puisi A','text','A','photos',jsonb_build_array(q.id)),jsonb_build_object('title','Puisi B','text','B','photos','[]'::jsonb),jsonb_build_object('title','Puisi C','text','C','photos','[]'::jsonb)));
 execute 'set local role authenticated'; perform public.submit_work_package(packet);
 begin perform public.submit_work_package(jsonb_set(packet,'{category}','"Visual Art"')); raise exception 'FAIL visual metadata'; exception when raise_exception then if SQLERRM not like 'Konfirmasi sumber%' then raise; end if; end;
 execute 'reset role';
 if (select public from storage.buckets where id='bestari-private-works') then raise exception 'FAIL public bucket'; end if;
 if has_table_privilege('anon','public.work_photos','SELECT') then raise exception 'FAIL anon'; end if;
end $$;
rollback;
