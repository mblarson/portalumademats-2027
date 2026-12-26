-- The dashboard owner retrieves or rotates this secret in Supabase Vault.
do $$
begin
  if not exists(select from vault.secrets where name='portal_admin_password') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(16),'hex'),
      'portal_admin_password','Portal UMADEMATS • /admin');
  end if;
end $$;

create schema if not exists portal_private;
revoke all on schema portal_private from public, anon, authenticated;
create table portal_private.admin_sessions(
  token_hash bytea primary key,
  secret_version timestamptz not null,
  expires_at timestamptz not null
);
alter table portal_private.admin_sessions enable row level security;
revoke all on portal_private.admin_sessions from public, anon, authenticated;

create function public.portal_admin_access(operation text, credential text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  secret_value text;
  version_at timestamptz;
  token text;
begin
  if credential is null or octet_length(credential) not between 1 and 256 then return null; end if;
  if operation = 'logout' then
    delete from portal_private.admin_sessions where token_hash=extensions.digest(credential,'sha256');
    return 'ok';
  end if;
  select updated_at into version_at from vault.secrets where name='portal_admin_password';
  if operation = 'check' then
    if exists(select from portal_private.admin_sessions where token_hash=extensions.digest(credential,'sha256')
      and expires_at>now() and secret_version=version_at) then return 'ok'; end if;
  elsif operation = 'login' then
    select decrypted_secret into secret_value from vault.decrypted_secrets where name='portal_admin_password';
    if length(secret_value)>=16 and extensions.digest(credential,'sha256')=extensions.digest(secret_value,'sha256') then
      token := encode(extensions.gen_random_bytes(32),'hex');
      delete from portal_private.admin_sessions where expires_at<=now() or secret_version<>version_at;
      insert into portal_private.admin_sessions values(extensions.digest(token,'sha256'),version_at,now()+interval '8 hours');
      return token;
    end if;
  end if;
  return null;
end $$;
revoke all on function public.portal_admin_access(text,text) from public;
grant execute on function public.portal_admin_access(text,text) to anon,authenticated;
