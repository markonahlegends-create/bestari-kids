create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 submission_id uuid references public.submissions(id) on delete set null,
 title text not null,
 message text not null,
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index notifications_owner_date_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;
grant update(read_at) on public.notifications to authenticated;
create policy notifications_read_own on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_ack_own on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create function public.notify_submission_review() returns trigger
language plpgsql security definer set search_path='' as $$
declare label text;
begin
 if new.status is distinct from old.status or new.is_public is distinct from old.is_public or new.reviewer_note is distinct from old.reviewer_note then
  label := case when new.status='pending' then 'Revisi terkirim'
    when new.status='rejected' then 'Perlu revisi'
    when new.is_public then 'Tayang publik'
    when old.is_public then 'Publikasi ditarik'
    else 'Disetujui—belum tayang' end;
  insert into public.notifications(user_id,submission_id,title,message)
   values(new.user_id,new.id,label,new.title || case when new.status='pending' then ' — Menunggu moderasi ulang.' when new.reviewer_note is not null then ' — ' || new.reviewer_note else '' end);
 end if;
 return new;
end $$;
revoke all on function public.notify_submission_review() from public,anon,authenticated;
create trigger bestari_review_notification after update on public.submissions for each row execute function public.notify_submission_review();

create function public.resubmit_revision(work_id uuid, new_title text, new_content text, new_category text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if auth.uid() is null then raise exception 'Silakan masuk kembali.'; end if;
 update public.submissions set title=trim(new_title),content=trim(new_content),category=new_category,
 status='pending',is_public=false,published_at=null,reviewer_note=null,reviewer_id=null,reviewed_at=null
 where id=work_id and user_id=auth.uid() and status='rejected' and not is_public
 returning id into result;
 if result is null then raise exception 'Kiriman bukan milik Anda atau tidak lagi berstatus perlu revisi. Muat ulang.'; end if;
 return result;
end $$;
revoke all on function public.resubmit_revision(uuid,text,text,text) from public,anon;
grant execute on function public.resubmit_revision(uuid,text,text,text) to authenticated;

-- Seed the current review state once so existing testers also see an update.
insert into public.notifications(user_id,submission_id,title,message)
select user_id,id,case when status='rejected' then 'Perlu revisi' when is_public then 'Tayang publik' else 'Disetujui—belum tayang' end,
 title || case when reviewer_note is not null then ' — ' || reviewer_note else '' end
from public.submissions where status in ('approved','rejected');
