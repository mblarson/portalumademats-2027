-- Optional, bounded dimensions. Legacy clients continue to insert only page.
alter table public.site_visits
  add column entry_device text check (entry_device in ('Celular','Tablet','Computador')),
  add column entry_source text check (entry_source in ('Instagram','WhatsApp','Facebook','Google','Interno','Outro site','Direto / desconhecido'));

create function public.portal_access_report() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  local_today date := (now() at time zone 'America/Campo_Grande')::date;
  report jsonb;
begin
  if public.portal_admin_access('check', nullif(current_setting('request.headers',true),'')::jsonb->>'x-portal-admin') is distinct from 'ok' then
    raise insufficient_privilege;
  end if;
  with visits as (
    select created_at, created_at at time zone 'America/Campo_Grande' as local_time,
      case lower(rtrim(page,'/'))
        when '' then 'Início' when '/biblia' then 'Bíblia'
        when '/lideraumademats' then 'Lidera' when '/lidera' then 'Lidera'
        when '/missao' then 'Missão' when '/camisetas' then 'Camisetas'
        when '/pedircamiseta' then 'Pedido de camiseta' when '/loja' then 'Loja'
        when '/games' then 'Games' else 'Outras páginas' end as label,
      entry_device, entry_source
    from public.site_visits
    where created_at <= now() and page !~* '^/(admin|estoque)(/|$)'
  ), buckets as (
    select local_today-local_time::date as age, extract(hour from local_time)::int as hour,
      label, entry_device as device, entry_source as source, count(*) as n
    from visits where local_time::date >= local_today-59 group by 1,2,3,4,5
  )
  select jsonb_build_object('today',local_today,'updated',now(),
    'total',count(*),'day',count(*) filter(where created_at>=now()-interval '24 hours'),
    'rows',coalesce((select jsonb_agg(buckets) from buckets),'[]'::jsonb))
  into report from visits;
  return report;
end $$;
revoke all on function public.portal_access_report() from public, authenticated;
grant execute on function public.portal_access_report() to anon;
