alter table public.profiles add column account_type text not null default 'adult' check(account_type in ('adult','guardian'));
create or replace function public.create_bestari_profile() returns trigger language plpgsql security definer set search_path='' as $$
declare requested_alias text;
begin
 requested_alias:=trim(coalesce(new.raw_user_meta_data->>'alias',''));
 if requested_alias !~ '^[A-Za-z][A-Za-z0-9_-]{2,19}$' then requested_alias:='member_'||left(replace(new.id::text,'-',''),10);end if;
 insert into public.profiles(id,alias,account_type) values(new.id,requested_alias,case when new.raw_user_meta_data->>'account_type'='guardian' then 'guardian' else 'adult' end) on conflict(id) do nothing;
 return new;
end $$;
create table public.participant_applications (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
 full_name text not null check(length(trim(full_name)) between 1 and 120), guardian_name text not null check(length(trim(guardian_name)) between 1 and 120),
 relationship text not null check(relationship in ('Orang tua','Wali sah','Guru pendamping')),
 school text not null check(length(trim(school)) between 1 and 160), school_level text not null check(school_level in ('TK/PAUD','SD','SMP','SMA')), grade text not null check(length(trim(grade)) between 1 and 30),
 status text not null default 'draft' check(status in ('draft','pending','approved','rejected','withdrawn')),
 created_at timestamptz not null default now(), submitted_at timestamptz, reviewed_at timestamptz, note text not null default ''
);
alter table public.participant_applications enable row level security;
revoke all on public.participant_applications from public,anon,authenticated;
grant select on public.participant_applications to authenticated;
create policy application_private_read on public.participant_applications for select to authenticated using(owner_id=auth.uid() or public.is_bestari_admin());
create index application_owner on public.participant_applications(owner_id,created_at);
create table public.participant_review_events(id uuid primary key default gen_random_uuid(),participant_id uuid references public.participant_applications(id) on delete cascade,reviewer_id uuid references public.profiles(id),decision text not null,note text not null,created_at timestamptz not null default now());
alter table public.participant_review_events enable row level security;
revoke all on public.participant_review_events from public,anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('bestari-private-consents','bestari-private-consents',false,5242880,array['application/pdf']);
create policy consent_private_read on storage.objects for select to authenticated using(bucket_id='bestari-private-consents' and exists(select 1 from public.participant_applications a where name=a.owner_id::text||'/'||a.id::text||'.pdf' and (a.owner_id=auth.uid() or public.is_bestari_admin())));
create policy consent_draft_insert on storage.objects for insert to authenticated with check(bucket_id='bestari-private-consents' and exists(select 1 from public.participant_applications a where a.owner_id=auth.uid() and a.status='draft' and name=a.owner_id::text||'/'||a.id::text||'.pdf'));
create policy consent_draft_update on storage.objects for update to authenticated using(bucket_id='bestari-private-consents' and exists(select 1 from public.participant_applications a where a.owner_id=auth.uid() and a.status='draft' and name=a.owner_id::text||'/'||a.id::text||'.pdf')) with check(bucket_id='bestari-private-consents' and exists(select 1 from public.participant_applications a where a.owner_id=auth.uid() and a.status='draft' and name=a.owner_id::text||'/'||a.id::text||'.pdf'));
create function public.save_participant(details jsonb, application_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and raw_user_meta_data->>'adult_test_confirmed'='true') then raise exception 'Akun dewasa dengan email terverifikasi diperlukan';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,727));
 if application_id is null and (select count(*) from public.participant_applications where owner_id=auth.uid())>=10 then raise exception 'Maksimal 10 profil peserta per akun';end if;
 update public.profiles set account_type='guardian' where id=auth.uid();
 if application_id is null then
 insert into public.participant_applications(owner_id,full_name,guardian_name,relationship,school,school_level,grade) values(auth.uid(),trim(details->>'full_name'),trim(details->>'guardian_name'),details->>'relationship',trim(details->>'school'),details->>'school_level',trim(details->>'grade')) returning id into result;
 else
 update public.participant_applications set full_name=trim(details->>'full_name'),guardian_name=trim(details->>'guardian_name'),relationship=details->>'relationship',school=trim(details->>'school'),school_level=details->>'school_level',grade=trim(details->>'grade'),status='draft' where id=application_id and owner_id=auth.uid() and status in ('draft','rejected','withdrawn') returning id into result;
 end if;
 if result is null then raise exception 'Pengajuan tidak dapat diubah';end if;return result;
end $$;
create function public.submit_participant(application_id uuid, consent_confirmed boolean) returns void language plpgsql security definer set search_path='' as $$
declare a public.participant_applications;
begin
 select * into a from public.participant_applications where id=application_id and owner_id=auth.uid() for update;
 if a.id is null or a.status<>'draft' or consent_confirmed is distinct from true then raise exception 'Lengkapi persetujuan orang tua/wali yang sah';end if;
 if not exists(select 1 from storage.objects where bucket_id='bestari-private-consents' and name=a.owner_id::text||'/'||a.id::text||'.pdf' and metadata->>'mimetype'='application/pdf') then raise exception 'Unggah PDF persetujuan dahulu';end if;
 update public.participant_applications set status='pending',submitted_at=now() where id=a.id;
end $$;
alter table public.submissions add column participant_id uuid references public.participant_applications(id);
create function public.review_participant(application_id uuid, decision text, review_note text default '') returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if decision not in ('approved','rejected') or length(review_note)>1000 then raise exception 'Keputusan tidak valid';end if;
 perform 1 from public.participant_applications where id=application_id and status in ('pending','approved') for update;
 if not found then raise exception 'Status sudah berubah; muat ulang';end if;
 if decision='rejected' then update public.submissions set is_public=false,status='rejected',published_at=null where participant_id=application_id;end if;
 update public.participant_applications set status=decision,note=review_note,reviewed_at=now() where id=application_id;
 insert into public.participant_review_events(participant_id,reviewer_id,decision,note) values(application_id,auth.uid(),decision,review_note);
end $$;
create function public.withdraw_participant(application_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.participant_applications where id=application_id and owner_id=auth.uid() for update;
 if not found then raise exception 'Profil tidak ditemukan';end if;
 update public.submissions set is_public=false,status='rejected',published_at=null where participant_id=application_id;
 update public.participant_applications set status='withdrawn' where id=application_id;
 insert into public.participant_review_events(participant_id,reviewer_id,decision,note) values(application_id,auth.uid(),'withdrawn','Persetujuan ditarik pemilik akun');
end $$;
create function public.enforce_participant_submission() returns trigger language plpgsql security definer set search_path='' as $$
declare a public.participant_applications;
begin
 if new.status='rejected' and not new.is_public then return new;end if;
 if new.participant_id is null then
  if exists(select 1 from public.profiles where id=new.user_id and account_type='guardian') then raise exception 'Pilih profil peserta yang disetujui di form paket';end if;
 else
  select * into a from public.participant_applications where id=new.participant_id for share;
  if a.id is null or a.owner_id<>new.user_id or a.status<>'approved' then raise exception 'Profil peserta belum disetujui atau persetujuan telah dicabut';end if;
  if (new.category in ('Komik','Jurnalistik') and a.school_level not in ('SMP','SMA')) or (new.category in ('Poster','Visual Art','Cerpen') and a.school_level not in ('SD','SMP','SMA')) or (new.category='Gambar Mewarnai' and a.school_level<>'TK/PAUD') then raise exception 'Rubrik tidak sesuai jenjang peserta';end if;
 end if;return new;
end $$;
create trigger bestari_participant_guard before insert or update on public.submissions for each row execute function public.enforce_participant_submission();
revoke all on function public.enforce_participant_submission() from public,anon,authenticated;
revoke all on function public.save_participant(jsonb,uuid),public.submit_participant(uuid,boolean),public.review_participant(uuid,text,text),public.withdraw_participant(uuid) from public,anon;
grant execute on function public.save_participant(jsonb,uuid),public.submit_participant(uuid,boolean),public.review_participant(uuid,text,text),public.withdraw_participant(uuid) to authenticated;

