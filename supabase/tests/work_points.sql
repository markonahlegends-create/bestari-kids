begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); w uuid; first_work uuid; r jsonb; i integer; stamp timestamptz;
begin
 insert into auth.users(id,raw_user_meta_data) values(a,'{"adult_test_confirmed":true}'),(b,'{"adult_test_confirmed":true}');
 for i in 1..4 loop
  delete from public.pilot_write_events where user_id=a;
  insert into public.submissions(user_id,category,title,content) values(a,'Cerpen','Fictional points '||i,'Fictional') returning id into w;
  if i=1 then first_work:=w; end if;
  update public.submissions set status='approved' where id=w;
  update public.work_point_origins set first_approved_at=now()+i*interval '1 second' where submission_id=w;
 end loop;
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
 r:=public.my_work_points();
 if (r->>'total')::int<>30 or (r->>'count')::int<>4 then raise exception 'FAIL monthly cap %',r; end if;
 begin perform 1 from public.work_point_origins; raise exception 'FAIL direct ledger read'; exception when insufficient_privilege then null; end;
 begin update public.work_point_origins set month_key=current_date; raise exception 'FAIL tamper'; exception when insufficient_privilege then null; end;
 execute 'reset role';
 select first_approved_at into stamp from public.work_point_origins where submission_id=first_work;
 update public.submissions set is_public=true,published_at=now() where id=first_work;
 update public.submissions set is_public=false where id=first_work;
 update public.submissions set status='rejected' where id=first_work;
 execute 'set local role authenticated';r:=public.my_work_points();execute 'reset role';
 if (r->>'total')::int<>30 then raise exception 'FAIL vacant slot'; end if;
 update public.submissions set status='approved' where id=first_work;
 if (select first_approved_at from public.work_point_origins where submission_id=first_work)<>stamp then raise exception 'FAIL duplicate approval'; end if;
 update public.work_point_origins set month_key=(date_trunc('month',now() at time zone 'Asia/Jakarta')-interval '1 month')::date where submission_id=first_work;
 execute 'set local role authenticated';r:=public.my_work_points();execute 'reset role';
 if (r->>'total')::int<>40 or (r->>'month_total')::int<>30 then raise exception 'FAIL month separation %',r; end if;
 update public.submissions set status='rejected' where id=first_work;
 execute 'set local role authenticated';r:=public.my_work_points();execute 'reset role';
 if (r->>'total')::int<>30 then raise exception 'FAIL revoke'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);execute 'set local role authenticated';r:=public.my_work_points();execute 'reset role';
 if (r->>'total')::int<>0 or (r->>'count')::int<>0 then raise exception 'FAIL cross owner'; end if;
 execute 'set local role anon';
 begin perform public.my_work_points();raise exception 'FAIL anonymous';exception when insufficient_privilege then null;end;
 execute 'reset role';
end $$;
rollback;
