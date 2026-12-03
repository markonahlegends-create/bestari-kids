-- Dedicated pilot only. All fictional fixtures rolled back.
begin;
do $$ declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); w uuid:=gen_random_uuid(); adm uuid; n integer; begin
select id into strict adm from public.profiles where role='admin';
insert into auth.users(id,raw_user_meta_data) values(a,'{"adult_test_confirmed":true}'),(b,'{"adult_test_confirmed":true}');
insert into public.submissions(id,user_id,category,title,content) values(w,a,'Cerpen','Inbox test','A B');
if not exists(select 1 from public.notifications where submission_id=w and user_id=adm and title='Kiriman baru') then raise exception 'FAIL admin new'; end if;
update public.submissions set status='rejected',reviewer_note='Revise test' where id=w;
update public.pilot_write_events set created_at=clock_timestamp()-interval '61 seconds' where user_id=a;
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
select count(*) into n from public.notifications where submission_id=w; if n<>2 then raise exception 'FAIL owner history isolation %',n; end if;
perform public.resubmit_revision(w,'Inbox revised','A B C','Cerpen'); execute 'reset role';
if not exists(select 1 from public.notifications where submission_id=w and user_id=adm and title='Revisi masuk') then raise exception 'FAIL admin revision'; end if;
perform set_config('request.jwt.claim.sub',b::text,true); execute 'set local role authenticated';
if exists(select 1 from public.notifications where submission_id=w) then raise exception 'FAIL unrelated member history'; end if;
if exists(select 1 from public.submissions where id=w) then raise exception 'FAIL unrelated detail'; end if; execute 'reset role';
perform set_config('request.jwt.claim.sub',adm::text,true); execute 'set local role authenticated';
select count(*) into n from public.notifications where submission_id=w and user_id=a; if n<>3 then raise exception 'FAIL admin history %',n; end if;
update public.notifications set read_at=now() where submission_id=w and user_id=a; get diagnostics n=row_count; if n<>0 then raise exception 'FAIL admin modifies member inbox'; end if;
end $$;
rollback;
select 'PASS admin inbox and isolated history; fixtures rolled back' as result;
