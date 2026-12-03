create or replace function public.delete_admin_content(section text, record_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_bestari_admin() then raise exception 'Khusus admin';end if;
 if section='editorial' then delete from public.editorial_articles where id=record_id;
 elsif section='ads' then delete from public.sponsor_slots where id=record_id;
 else raise exception 'Bagian tidak dapat dihapus';end if;
 if not found then raise exception 'Data tidak ditemukan';end if;
end $$;
revoke all on function public.delete_admin_content(text,uuid) from public,anon;
grant execute on function public.delete_admin_content(text,uuid) to authenticated;
