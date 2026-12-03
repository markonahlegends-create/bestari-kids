-- Live pilot test using transaction-only fictional fixtures; never restore live data.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); w uuid:=gen_random_uuid(); n integer; saved json; i integer;
begin
 insert into auth.users(id,raw_user_meta_data) values(a,'{"adult_test_confirmed":true}'),(b,'{"adult_test_confirmed":true}');
 insert into public.submissions(id,user_id,category,title,content) values(w,a,'Cerpen','Operations fixture','A B');
 begin
  insert into public.submissions(user_id,category,title,content) values(a,'Cerpen','Spam fixture','Fictional');
  raise exception 'FAIL cooldown';
 exception when raise_exception then if SQLERRM not like 'PILOT_RATE_LIMIT:%' then raise; end if; end;
 delete from public.submissions where id=w;
 begin
  insert into public.submissions(user_id,category,title,content) values(a,'Cerpen','Delete bypass','Fictional');
  raise exception 'FAIL delete bypass';
 exception when raise_exception then if SQLERRM not like 'PILOT_RATE_LIMIT:%' then raise; end if; end;
 update public.pilot_write_events set created_at=clock_timestamp()-interval '61 seconds' where user_id=a;
 insert into public.submissions(id,user_id,category,title,content) values(w,a,'Cerpen','Operations fixture','A B');
 update public.submissions set status='rejected' where id=w;
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
 begin
  perform public.resubmit_revision(w,'Revised','Fictional','Cerpen'); raise exception 'FAIL revision cooldown';
 exception when raise_exception then if SQLERRM not like 'PILOT_RATE_LIMIT:%' then raise; end if; end;
 execute 'reset role';
 update public.pilot_write_events set created_at=clock_timestamp()-interval '61 seconds' where user_id=a;
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
 perform public.resubmit_revision(w,'Revised','Fictional','Cerpen');
 for i in 1..6 loop perform public.report_pilot_error('data_load','dashboard'); end loop;
 perform public.report_pilot_error('private text must not persist','dashboard');
 begin perform 1 from public.pilot_error_summary(); raise exception 'FAIL member metrics'; exception when insufficient_privilege then null; end;
 begin perform 1 from public.pilot_error_events; raise exception 'FAIL raw telemetry'; exception when insufficient_privilege then null; end;
 execute 'reset role';
 select count(*) into n from public.pilot_error_events where user_id=a; if n<>5 then raise exception 'FAIL bounded telemetry %',n; end if;
 delete from public.pilot_write_events where user_id=a;
 insert into public.pilot_write_events(user_id,created_at) select a,clock_timestamp()-interval '2 minutes' from generate_series(1,10);
 begin insert into public.submissions(user_id,category,title,content) values(a,'Cerpen','Daily cap','Fictional'); raise exception 'FAIL daily cap'; exception when raise_exception then if SQLERRM not like 'PILOT_RATE_LIMIT:%' then raise; end if; end;
 update public.pilot_write_events set created_at=clock_timestamp()-interval '25 hours' where ctid=(select ctid from public.pilot_write_events where user_id=a limit 1);
 insert into public.submissions(user_id,category,title,content) values(a,'Cerpen','Expired event allows write','Fictional');
 insert into public.submissions(user_id,category,title,content) values(b,'Cerpen','Independent account','Fictional');
 select row_to_json(s) into saved from public.submissions s where id=w;
 create temp table qa_restore (like public.submissions including all) on commit drop;
 insert into qa_restore select (json_populate_record(null::public.submissions,saved)).*;
 if not exists(select 1 from qa_restore r where row_to_json(r)::jsonb=saved::jsonb) then raise exception 'FAIL fixture restore round trip'; end if;
end $$;
rollback;
select 'PASS cooldown, deletion bypass, revision throttle, daily cap/expiry, independent account, private bounded telemetry, fixture restore round-trip; rolled back' as result;
