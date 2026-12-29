-- A sessão do Admin permite excluir somente o cadastro indicado do Lidera.
create function public.portal_remove_lidera_profile(credential text, profile_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if public.portal_admin_access('check',credential) is distinct from 'ok' then
    return false;
  end if;
  delete from public.lidera_logins where id = profile_id;
  return found;
end
$$;
revoke all on function public.portal_remove_lidera_profile(text,uuid) from public, authenticated;
grant execute on function public.portal_remove_lidera_profile(text,uuid) to anon;
