-- Transaction-only fixtures. Requires an already migrated adult pilot.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); w uuid:=gen_random_uuid(); n integer;
begin
 insert into auth.users(id,raw_user_meta_data) values(a,'{"adult_test_confirmed":true}'),(b,'{"adult_test_confirmed":true}');
 insert into public.submissions(id,user_id,category,title,content) values(w,a,'Cerpen','Fictional test','Fictional text');
 update public.submissions set status='rejected',reviewer_note='Fictional revision request' where id=w;
 if not exists(select 1 from public.notifications where submission_id=w and user_id=a and title='Perlu revisi') then raise exception 'FAIL revision notification'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true); execute 'set local role authenticated';
 if exists(select 1 from public.notifications where submission_id=w) then raise exception 'FAIL notification isolation'; end if;
 begin
  perform public.resubmit_revision(w,'Intruder','Intruder','Cerpen');
  raise exception 'FAIL cross-owner revision';
 exception when raise_exception then
  if SQLERRM='FAIL cross-owner revision' then raise; end if;
 end;
 execute 'reset role';
 update public.pilot_write_events set created_at=clock_timestamp()-interval '61 seconds' where user_id=a;
 perform set_config('request.jwt.claim.sub',a::text,true); execute 'set local role authenticated';
 if not exists(select 1 from public.notifications where submission_id=w) then raise exception 'FAIL owner notification'; end if;
 update public.notifications set read_at=now() where submission_id=w;
 get diagnostics n=row_count; if n<>2 then raise exception 'FAIL read acknowledgement'; end if;
 perform public.resubmit_revision(w,'Revised fictional title','Revised fictional text','Puisi');
 if not exists(select 1 from public.submissions where id=w and status='pending' and title='Revised fictional title' and content='Revised fictional text' and category='Puisi' and not is_public and reviewer_note is null and reviewer_id is null and published_at is null and reviewed_at is null) then raise exception 'FAIL revision reset'; end if;
 begin
  perform public.resubmit_revision(w,'Again','Again','Cerpen');
  raise exception 'FAIL pending editable';
 exception when raise_exception then
  if SQLERRM='FAIL pending editable' then raise; end if;
 end;
 execute 'reset role';
 update public.submissions set status='approved' where id=w;
 update public.submissions set is_public=true,published_at=now() where id=w;
 update public.submissions set is_public=false,published_at=null where id=w;
 select count(*) into n from public.notifications where submission_id=w and user_id=a;
 if n<>6 then raise exception 'FAIL lifecycle event count %',n; end if;
end $$;
rollback;
select 'PASS: revision and notification lifecycle; fixtures rolled back' as result;
