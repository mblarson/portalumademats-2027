create table portal_private.login_failures (
  source_hash bytea primary key,
  since timestamptz not null,
  attempts integer not null
);
alter table portal_private.login_failures enable row level security;
revoke all on portal_private.login_failures from public,anon,authenticated;

create or replace function public.portal_admin_access(operation text, credential text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  secret_value text;
  version_at timestamptz;
  token text;
  source_id bytea;
  failures int;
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
    -- Count attempts per gateway address, retaining no raw IP addresses.
    source_id := extensions.digest(coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'cf-connecting-ip',inet_client_addr()::text,'local'),'sha256');
    insert into portal_private.login_failures as f values(source_id,now(),1)
    on conflict(source_hash) do update set
      attempts = case when f.since < now()-interval '1 minute' then 1 else f.attempts+1 end,
      since = case when f.since < now()-interval '1 minute' then now() else f.since end
    returning attempts into failures;
    if failures>12 then return null; end if;
    select decrypted_secret into secret_value from vault.decrypted_secrets where name='portal_admin_password';
    if length(secret_value)>=12 and extensions.digest(credential,'sha256')=extensions.digest(secret_value,'sha256') then
      delete from portal_private.login_failures where source_hash=source_id or since < now()-interval '1 day';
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
