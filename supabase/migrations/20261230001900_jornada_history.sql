-- Only the selected participant's saved position and checkpoint history.
create function portal_private.jornada_history(player_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if portal_private.admin_active() is not true then return null; end if;
  if not exists(select from public.jb_profiles where user_id=player_id) then
    return jsonb_build_object('missing',true);
  end if;
  return (
    select coalesce(jsonb_object_agg(w.world_id,jsonb_build_object(
      'clock',case when w.travel->>'clock' ~ '^[0-9]{1,16}$' then (w.travel->>'clock')::bigint else 0 end,
      'sealed',(case when w.world_id='GEN-ORIGINS' then 'seal-origins' else 'seal-'||w.world_id end)=any(w.rewards),
      'checkins',coalesce((
        select jsonb_object_agg(c.stage_id,jsonb_build_object('date',c.completed_on,'estimated',c.estimated))
        from portal_private.jb_checkins c
        where c.user_id=w.user_id and c.world_id=w.world_id
      ),'{}'::jsonb)
    )),'{}'::jsonb)
    from public.jb_worlds w
    where w.user_id=player_id and exists (
      select from portal_private.jb_stages s where s.world_id=w.world_id
    )
  );
end $$;
revoke all on function portal_private.jornada_history(uuid) from public,authenticated;
grant execute on function portal_private.jornada_history(uuid) to anon;
create function public.jornada_history(player_id uuid)
returns jsonb language sql stable security invoker set search_path=''
return portal_private.jornada_history(player_id);
revoke all on function public.jornada_history(uuid) from public,authenticated;
grant execute on function public.jornada_history(uuid) to anon;
