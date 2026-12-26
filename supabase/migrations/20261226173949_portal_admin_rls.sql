-- Activate only after all admin clients send server-validated sessions.
-- Keep ownership checks on profiles and reading progress, and published slides.
drop policy if exists "Enable insert access for all users" on public.automation_logs;
drop policy if exists "Enable read access for all users" on public.automation_logs;
drop policy if exists "Controle administrativo de avisos" on public.bible_announcements;
drop policy if exists "Leitura pública de avisos" on public.bible_announcements;
drop policy if exists "Permitir gravação para todos" on public.estoque_eventos;
drop policy if exists "Permitir leitura para todos" on public.estoque_eventos;
drop policy if exists "Permitir gravação para todos" on public.estoque_produtos;
drop policy if exists "Permitir leitura para todos" on public.estoque_produtos;
drop policy if exists "Permitir gravação para todos" on public.estoque_variacoes;
drop policy if exists "Permitir leitura para todos" on public.estoque_variacoes;
drop policy if exists "Permitir gravação para todos" on public.estoque_venda_itens;
drop policy if exists "Permitir leitura para todos" on public.estoque_venda_itens;
drop policy if exists "Permitir gravação para todos" on public.estoque_vendas;
drop policy if exists "Permitir leitura para todos" on public.estoque_vendas;
drop policy if exists "Gestão total de slides pelo Admin" on public.hero_slides;
drop policy if exists "Gravação pública/admin de hero_slides" on public.hero_slides;
drop policy if exists "Leitura pública de hero_slides" on public.hero_slides;
drop policy if exists "Permitir leitura total administrativa" on public.lidera_logins;
drop policy if exists "Permitir leitura total para liderança autenticada" on public.lidera_logins;
drop policy if exists "Public Delete" on public.pedidos_camisetas;
drop policy if exists "Public Insert" on public.pedidos_camisetas;
drop policy if exists "Public Read" on public.pedidos_camisetas;
drop policy if exists "Allow anon insert" on public.presence_records;
drop policy if exists "Allow anon select" on public.presence_records;
drop policy if exists "Admin update access" on public.site_config;
drop policy if exists "Gravação pública/admin de site_config" on public.site_config;
drop policy if exists "Leitura pública de site_config" on public.site_config;
drop policy if exists "Public insert config" on public.site_config;
drop policy if exists "Public read access" on public.site_config;
drop policy if exists "Public read config" on public.site_config;
drop policy if exists "Public update config" on public.site_config;
drop policy if exists "Enable insert for everyone" on public.site_visits;
drop policy if exists "Enable read access for everyone" on public.site_visits;
drop policy if exists "Public insert visits" on public.site_visits;
drop policy if exists "Public read visits" on public.site_visits;
drop policy if exists "Leitura Publica Painel" on public.user_progress;
alter table public.lidera_materials enable row level security;
alter table public.lidera_orientations enable row level security;
create policy portal_admin on public.automation_logs for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.bible_announcements for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.estoque_eventos for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.estoque_produtos for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.estoque_variacoes for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.estoque_venda_itens for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.estoque_vendas for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.hero_slides for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.lidera_logins for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.pedidos_camisetas for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.presence_records for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.site_config for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.site_visits for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.user_progress for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.lidera_materials for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_admin on public.lidera_orientations for all to anon
 using ((select portal_private.admin_active())) with check ((select portal_private.admin_active()));
create policy portal_course on public.lidera_orientations for select to anon, authenticated using (is_published);
create policy portal_material on public.lidera_materials for select to anon, authenticated using (
 exists(select 1 from public.lidera_orientations o where o.id=lidera_materials.orientation_id and o.is_published));
create policy portal_config on public.site_config for select to anon, authenticated using (key='landing_page');
create policy portal_shirt on public.pedidos_camisetas for insert to anon, authenticated with check(true);
create policy portal_visit on public.site_visits for insert to anon, authenticated with check(true);
-- Match notices to stable reader IDs. Stop on ambiguity rather than grant access by display name.
alter table public.bible_announcements add column recipient_id uuid;
update public.bible_announcements b set recipient_id=(
  select distinct p.user_id from public.user_progress p where p.user_name=b.user_name
);
alter table public.bible_announcements alter column recipient_id set not null;
create function portal_private.assign_recipient() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
  if new.recipient_id is null then
    new.recipient_id := (select distinct user_id from public.user_progress where user_name=new.user_name);
  end if;
  return new;
end $$;
create trigger assign_recipient before insert on public.bible_announcements
for each row execute function portal_private.assign_recipient();
revoke update on public.bible_announcements from authenticated;
grant update(last_acknowledged_at) on public.bible_announcements to authenticated;
create policy portal_notice on public.bible_announcements for select to authenticated
 using (is_active and recipient_id=(select auth.uid()));
create policy portal_ack on public.bible_announcements for update to authenticated
 using (is_active and recipient_id=(select auth.uid())) with check (is_active and recipient_id=(select auth.uid()));

-- Storage accepts only paths reserved by a valid admin session.
create table portal_private.cover_uploads(path text primary key, expires_at timestamptz not null);
alter table portal_private.cover_uploads enable row level security;
revoke all on portal_private.cover_uploads from public,anon,authenticated;
create function public.portal_cover_path(credential text,extension text) returns text
language plpgsql security definer set search_path='' as $$
declare target text;
begin
 if public.portal_admin_access('check',credential) is distinct from 'ok'
    or extension is null or extension !~ '^(jpg|jpeg|png|webp|gif|avif|heic|heif|jfif|bmp)$' then return null; end if;
 target := 'cover-'||gen_random_uuid()::text||'.'||extension;
 delete from portal_private.cover_uploads where expires_at<=now();
 insert into portal_private.cover_uploads values(target,now()+interval '10 minutes');
 return target;
end $$;
revoke all on function public.portal_cover_path(text,text) from public;
grant execute on function public.portal_cover_path(text,text) to anon;
create function portal_private.cover_reserved(target text) returns boolean
language sql security definer stable set search_path='' as $$
 select exists(select from portal_private.cover_uploads where path=target and expires_at>now())
$$;
revoke all on function portal_private.cover_reserved(text) from public;
grant execute on function portal_private.cover_reserved(text) to anon,authenticated;
alter policy portal_cover_insert on storage.objects with check (
 bucket_id='lider_covers' and portal_private.cover_reserved(name)
);

-- Verify the gateway and public access in the same transaction. No real session is needed.
do $$
declare
  test_session text := encode(extensions.gen_random_bytes(32),'hex');
  original_headers text := current_setting('request.headers',true);
  expected bigint;
  actual bigint;
begin
  select count(*) into expected from public.estoque_produtos;
  insert into portal_private.admin_sessions(token_hash,secret_version,expires_at)
    select extensions.digest(test_session,'sha256'),updated_at,now()+interval '1 minute'
    from vault.secrets where name='portal_admin_password';
  perform set_config('request.headers','{}',true);
  set local role anon;
  if exists(select from public.estoque_produtos) or exists(select from public.lidera_logins)
    or exists(select from public.pedidos_camisetas) or exists(select from public.user_progress)
    or exists(select from public.bible_announcements)
    or exists(select from public.lidera_orientations where not is_published)
    or exists(select from public.hero_slides where not is_active)
    then raise exception 'Unexpected public access'; end if;
  perform set_config('request.headers',json_build_object('x-portal-admin',test_session)::text,true);
  select count(*) into actual from public.estoque_produtos;
  if actual<>expected then raise exception 'Admin session not recognized'; end if;
  reset role;
  perform set_config('request.headers',coalesce(original_headers,'{}'),true);
  delete from portal_private.admin_sessions where token_hash=extensions.digest(test_session,'sha256');
end $$;
