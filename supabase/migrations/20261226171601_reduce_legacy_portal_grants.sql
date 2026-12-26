-- Remove DDL and unused DML privileges without changing live portal workflows.
revoke truncate, references, trigger on
 public.automation_logs, public.bible_announcements, public.estoque_eventos,
 public.estoque_produtos, public.estoque_venda_itens, public.estoque_vendas,
 public.estoque_variacoes, public.hero_slides, public.lidera_logins,
 public.lidera_materials, public.lidera_orientations, public.pedidos_camisetas,
 public.presence_records, public.site_config, public.site_visits, public.user_progress
 from public, anon, authenticated;
revoke update,delete on public.automation_logs,public.presence_records,public.site_visits,
 public.estoque_venda_itens from public, anon, authenticated;
revoke update on public.lidera_materials,public.user_progress,public.pedidos_camisetas from public,anon,authenticated;
revoke delete on public.site_config,public.lidera_logins from public,anon,authenticated;
revoke insert,update,delete on public.user_progress,public.lidera_logins from public,anon;
revoke execute on function public.update_updated_at_column() from public,anon,authenticated;

-- Preserve public reads of known asset URLs and new cover uploads, disallow overwrites.
drop policy "Acesso Total Lidera" on storage.objects;
drop policy "Public Access lider_covers 1ljqa4n_2" on storage.objects;
drop policy "Public Access lider_covers 1ljqa4n_0" on storage.objects;
drop policy "Public Access lider_covers 1ljqa4n_1" on storage.objects;
create policy portal_cover_insert on storage.objects for insert to anon, authenticated
 with check (bucket_id='lider_covers' and name ~* '^cover-[0-9]+[.](jpg|jpeg|png|webp|gif|avif|heic|heif|jfif|bmp)$');

-- RLS uses this helper after the session-aware portal is deployed.
create function portal_private.admin_active() returns boolean
language sql stable security invoker set search_path='' as $$
 select coalesce(public.portal_admin_access('check',
 nullif(current_setting('request.headers',true),'')::jsonb->>'x-portal-admin')='ok',false)
$$;
revoke all on function portal_private.admin_active() from public;
grant execute on function portal_private.admin_active() to anon,authenticated;
