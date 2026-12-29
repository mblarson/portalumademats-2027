-- Bind the existing session check at creation time. No new table or schema grants.
create function public.lidera_summary()
returns jsonb language sql stable security invoker set search_path=''
return (
  with leaders as materialized (
    select id, user_name, tipo_localidade, setor,
           coalesce(nullif(btrim(user_name),''),nullif(email,''),'Nome não informado') as label
    from public.lidera_logins
  ), top_sector as (
    select setor, count(*) as n from leaders
    where tipo_localidade='capital' and nullif(setor,'') is not null
    group by setor order by n desc, setor limit 1
  )
  select jsonb_build_object(
    'total', count(*),
    'capital', count(*) filter (where tipo_localidade='capital'),
    'interior', count(*) filter (where tipo_localidade='interior'),
    'names', array(select label from leaders order by user_name,id limit 3),
    'top', (select jsonb_build_object(
      'sector', t.setor, 'count', t.n,
      'names', array(select label from leaders l where l.tipo_localidade='capital'
                     and l.setor=t.setor order by l.user_name,l.id limit 3)
    ) from top_sector t)
  ) from leaders
  having portal_private.admin_active()
);
revoke all on function public.lidera_summary() from public, authenticated;
grant execute on function public.lidera_summary() to anon;
