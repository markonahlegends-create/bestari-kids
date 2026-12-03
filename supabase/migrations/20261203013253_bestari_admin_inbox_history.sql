-- Owners read their own inbox; admins may inspect linked moderation history.
create policy notifications_admin_history on public.notifications for select to authenticated
using (submission_id is not null and (select public.is_bestari_admin()));
create function public.notify_admin_submission() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='INSERT' then
  insert into public.notifications(user_id,submission_id,title,message)
  values(new.user_id,new.id,'Kiriman diterima',new.title || ' — Menunggu moderasi.');
 elsif not (old.status='rejected' and new.status='pending') then
  return new;
 end if;
 insert into public.notifications(user_id,submission_id,title,message)
 select id,new.id,case when TG_OP='INSERT' then 'Kiriman baru' else 'Revisi masuk' end,new.title || ' — Menunggu pemeriksaan admin.'
 from public.profiles where role='admin';
 return new;
end $$;
revoke all on function public.notify_admin_submission() from public,anon,authenticated;
create trigger bestari_admin_inbox after insert or update on public.submissions for each row execute function public.notify_admin_submission();
insert into public.notifications(user_id,submission_id,title,message)
select p.id,s.id,'Antrean menunggu',s.title || ' — Menunggu pemeriksaan admin.'
from public.profiles p cross join public.submissions s where p.role='admin' and s.status='pending';
