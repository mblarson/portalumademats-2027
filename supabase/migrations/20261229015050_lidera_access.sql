-- No user data or passwords are included in the migration.
create table portal_private.lidera_access (
  singleton boolean primary key default true check (singleton),
  verifier text not null
);
alter table portal_private.lidera_access enable row level security;
revoke all on portal_private.lidera_access from public,anon,authenticated;

create function public.lidera_check_password(candidate text, source_address text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  verifier text;
  origin_hash bytea;
  tries int;
begin
  if candidate is null or octet_length(candidate) not between 1 and 72 then return 403; end if;
  origin_hash := extensions.digest('lidera:' || coalesce(source_address,'unknown'),'sha256');
  insert into portal_private.login_failures as f values(origin_hash,now(),1)
  on conflict(source_hash) do update set
    attempts=case when f.since < now()-interval '1 minute' then 1 else f.attempts+1 end,
    since=case when f.since < now()-interval '1 minute' then now() else f.since end
  returning attempts into tries;
  if tries > 12 then return 429; end if;
  select a.verifier into verifier from portal_private.lidera_access a where singleton;
  if verifier is null then return 503; end if;
  if extensions.crypt(candidate,verifier) is distinct from verifier then return 403; end if;
  delete from portal_private.login_failures where source_hash=origin_hash;
  return 200;
end $$;
revoke all on function public.lidera_check_password(text,text) from public,anon,authenticated;
grant execute on function public.lidera_check_password(text,text) to service_role;
