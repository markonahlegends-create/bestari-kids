-- Fictional metadata only, no actual image bytes; rollback all fixtures.
begin;
do $$
declare a uuid:=gen_random_uuid(); w uuid:=gen_random_uuid(); p uuid:=gen_random_uuid(); n integer; object_path text;
begin
 insert into auth.users(id,raw_user_meta_data) values(a,'{"adult_test_confirmed":true}');
 object_path:=a::text||'/'||p::text||'.jpg';
 insert into public.submissions(id,user_id,category,title,content,work_package) values(w,a,'Cerpen','Fictional publication QA','Fictional content',jsonb_build_object('items',jsonb_build_array(jsonb_build_object('title','Fictional image','photos',jsonb_build_array(p)))));
 insert into public.work_photos(id,user_id,submission_id,path,verified) values(p,a,w,object_path,true);
 insert into storage.objects(bucket_id,name) values('bestari-private-works',object_path);
 execute 'set local role anon';
 select count(*) into n from public.published_work_photos where work_id=w; if n<>0 then raise exception 'FAIL pending visible'; end if;
 select count(*) into n from storage.objects where bucket_id='bestari-private-works' and name=object_path; if n<>0 then raise exception 'FAIL pending storage'; end if;
 execute 'reset role';
 update public.submissions set status='approved',is_public=true,published_at=now() where id=w;
 execute 'set local role anon';
 select count(*) into n from public.published_work_photos where work_id=w; if n<>1 then raise exception 'FAIL published missing'; end if;
 select count(*) into n from storage.objects where bucket_id='bestari-private-works' and name=object_path; if n<>1 then raise exception 'FAIL published storage'; end if;
 execute 'reset role';
 update public.submissions set is_public=false where id=w;
 execute 'set local role anon';
 select count(*) into n from public.published_work_photos where work_id=w; if n<>0 then raise exception 'FAIL withdrawn visible'; end if;
 select count(*) into n from storage.objects where bucket_id='bestari-private-works' and name=object_path; if n<>0 then raise exception 'FAIL withdrawn storage'; end if;
 execute 'reset role';
 if (select public from storage.buckets where id='bestari-private-works') then raise exception 'FAIL bucket public'; end if;
end $$;
rollback;
