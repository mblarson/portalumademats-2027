-- Latest dashboard readings only. No visitor identifiers or provider tokens.
create table portal_private.usage_readings (
 metric text primary key check(metric in ('transfer','requests','origin','cpu','functions','egress','cached','edge','mau')),
 amount numeric not null check(amount between 0 and 1000000000000),
 measured_at timestamptz not null default now()
);
revoke all on portal_private.usage_readings from public,anon,authenticated;

create function public.portal_usage(credential text, changes jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 k text;
 v jsonb;
 today date := (now() at time zone 'America/Campo_Grande')::date;
 report jsonb;
begin
 if public.portal_admin_access('check',credential) is distinct from 'ok' then return null; end if;
 for k,v in select * from jsonb_each(changes) loop
   if v='null'::jsonb then
     delete from portal_private.usage_readings where metric=k;
   elsif jsonb_typeof(v)='number' then
     insert into portal_private.usage_readings(metric,amount) values(k,v::numeric)
     on conflict(metric) do update set amount=excluded.amount,measured_at=now();
   else raise exception 'invalid reading'; end if;
 end loop;
 with totals as (
   select (created_at at time zone 'America/Campo_Grande')::date d,count(*) n
   from public.site_visits
   where created_at>=((today-29)::timestamp at time zone 'America/Campo_Grande') and created_at<=now()
   and page !~* '^/(admin|estoque)(/|$)' group by 1
 ), days as (select today-i d from generate_series(0,29) i)
 select jsonb_build_object(
    'at',now(),'days',jsonb_agg(jsonb_build_object('date',days.d,'visits',coalesce(n,0)) order by days.d),
    'database',pg_database_size(current_database()),
    'storage',(select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects),
    'readings',coalesce((select jsonb_object_agg(metric,jsonb_build_object('value',amount,'at',measured_at))
        from portal_private.usage_readings),'{}'::jsonb)
 ) into report from days left join totals using(d);
 return report;
end $$;
revoke all on function public.portal_usage(text,jsonb) from public,authenticated;
grant execute on function public.portal_usage(text,jsonb) to anon;
