-- Run against the dedicated adult pilot only. All fixtures are rolled back.
begin;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  admin_id uuid;
  work uuid := gen_random_uuid();
  affected integer;
begin
  select id into strict admin_id from public.profiles where role = 'admin';
  insert into auth.users (id, raw_user_meta_data) values
    (a, '{"adult_test_confirmed":true}'::jsonb),
    (b, '{"adult_test_confirmed":true}'::jsonb);
  insert into public.submissions (id,user_id,category,title,content)
    values (work,a,'Cerpen','RLS fictional test','Fictional adult pilot test.');

  perform set_config('request.jwt.claim.sub', b::text, true);
  execute 'set local role authenticated';
  if exists(select 1 from public.submissions where id=work) then raise exception 'FAIL: cross-user private read'; end if;
  if exists(select 1 from public.profiles where id=a) then raise exception 'FAIL: cross-user profile read'; end if;
  update public.submissions set status='approved' where id=work;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: member moderation'; end if;
  begin
    update public.profiles set role='admin' where id=b;
    raise exception 'FAIL: role escalation';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', a::text, true);
  execute 'set local role authenticated';
  if not exists(select 1 from public.submissions where id=work) then raise exception 'FAIL: owner read'; end if;
  update public.submissions set status='approved',is_public=true,published_at=now() where id=work;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: self publication'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  execute 'set local role authenticated';
  update public.submissions set status='approved' where id=work;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: admin approval'; end if;
  if exists(select 1 from public.published_works where id=work) then raise exception 'FAIL: approval published automatically'; end if;
  update public.submissions set is_public=true,published_at=now() where id=work;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', b::text, true);
  execute 'set local role authenticated';
  if exists(select 1 from public.submissions where id=work) then raise exception 'FAIL: raw published metadata exposed'; end if;
  if not exists(select 1 from public.published_works where id=work) then raise exception 'FAIL: curated view unreadable'; end if;
  execute 'reset role';

  execute 'set local role anon';
  if not exists(select 1 from public.published_works where id=work) then raise exception 'FAIL: anonymous gallery'; end if;
  begin
    perform 1 from public.submissions limit 1;
    raise exception 'FAIL: anonymous raw access';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  execute 'set local role authenticated';
  update public.submissions set is_public=false,published_at=null where id=work;
  if exists(select 1 from public.published_works where id=work) then raise exception 'FAIL: withdrawal'; end if;
  update public.submissions set status='rejected',reviewer_note='Fictional revision note' where id=work;
  if exists(select 1 from public.published_works where id=work) then raise exception 'FAIL: revision visible'; end if;
  execute 'reset role';
  if not exists(select 1 from public.submissions where id=work and status='rejected' and reviewer_note='Fictional revision note') then raise exception 'FAIL: revision not persisted'; end if;
end $$;
rollback;
select 'PASS: isolation, roles, approval, publication, withdrawal, revision; fixtures rolled back' as result;
