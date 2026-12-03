begin;
do $$
declare actor uuid:=gen_random_uuid(); admin_id uuid; article_id uuid; ad_id uuid; request_id uuid; n integer;
begin
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values(actor,now(),'{"adult_test_confirmed":true}');select id into admin_id from public.profiles where role='admin';
 perform set_config('request.jwt.claim.sub',actor::text,true);execute 'set local role authenticated';
 begin perform public.admin_workspace('users');raise exception 'FAIL nonadmin';exception when raise_exception then if SQLERRM<>'Khusus admin' then raise;end if;end;
 request_id:=public.send_partnership('Fictional partner','A fictional educational collaboration proposal for QA only.');
 begin perform public.send_partnership('Fictional partner','A second fictional proposal should be throttled.');raise exception 'FAIL inquiry throttle';exception when raise_exception then if SQLERRM not like 'Tunggu 60%' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);
 article_id:=public.save_admin_content('editorial','{"title":"QA article","rubric":"Panduan","body":"Fictional QA content","status":"draft"}');
 ad_id:=public.save_admin_content('ads','{"title":"QA ad","sponsor":"Fictional","body":"QA contextual text only","link":"https://example.test","active":false}');
 execute 'set local role anon';select count(*) into n from public.published_editorial where id=article_id;if n<>0 then raise exception 'FAIL draft visible';end if;select count(*) into n from public.active_sponsors where id=ad_id;if n<>0 then raise exception 'FAIL inactive visible';end if;
 begin perform 1 from public.partnership_inquiries;raise exception 'FAIL inquiry leak';exception when insufficient_privilege then null;end;
 execute 'set local role authenticated';
 perform public.save_admin_content('editorial','{"title":"QA article","rubric":"Panduan","body":"Fictional QA content","status":"published"}',article_id);
 perform public.save_admin_content('ads','{"title":"QA ad","sponsor":"Fictional","body":"QA contextual text only","link":"https://example.test","active":true}',ad_id);
 begin perform public.save_admin_content('ads','{"title":"Bad","sponsor":"Fictional","body":"QA text","link":"javascript:alert(1)","active":true}');raise exception 'FAIL bad URL';exception when check_violation then null;end;
 perform public.save_admin_content('inquiries','{"status":"contacted"}',request_id);
 execute 'set local role anon';select count(*) into n from public.published_editorial where id=article_id;if n<>1 then raise exception 'FAIL published missing';end if;select count(*) into n from public.active_sponsors where id=ad_id;if n<>1 then raise exception 'FAIL active missing';end if;
 execute 'reset role';
end $$;
rollback;
