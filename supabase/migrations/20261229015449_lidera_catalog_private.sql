-- Apply after the portal uses lidera-catalogo. Leave portal_admin intact.
drop policy if exists portal_course on public.lidera_orientations;
drop policy if exists portal_material on public.lidera_materials;
do $$
begin
  if (select count(*) from pg_policies where schemaname='public'
      and tablename in ('lidera_materials','lidera_orientations') and policyname='portal_admin') <> 2
    then raise exception 'Missing portal_admin policies'; end if;
  set local role anon;
  if exists(select from public.lidera_materials) or exists(select from public.lidera_orientations)
    then raise exception 'Unexpected public catalog access'; end if;
  reset role;
end $$;
