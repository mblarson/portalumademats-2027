-- Until the first reorder, keep the existing newest-first order. Later additions
-- follow the manually ordered courses. Do not change creation dates or lessons.
alter table public.lidera_orientations add column display_order integer;

create function public.lidera_reorder(credential text, previous_ids uuid[], ordered_ids uuid[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare current_ids uuid[];
begin
  if public.portal_admin_access('check', credential) is distinct from 'ok' then
    return null;
  end if;
  lock table public.lidera_orientations in share row exclusive mode;
  select array_agg(id order by display_order asc nulls last, created_at desc, id)
    into current_ids from public.lidera_orientations;
  if current_ids is null or current_ids is distinct from previous_ids
    or array(select unnest(ordered_ids) order by 1) <> array(select unnest(current_ids) order by 1)
  then return false; end if;
  update public.lidera_orientations o set display_order = s.position::integer
    from unnest(ordered_ids) with ordinality as s(id,position)
    where o.id = s.id and o.display_order is distinct from s.position;
  return true;
end $$;
revoke all on function public.lidera_reorder(text,uuid[],uuid[]) from public,authenticated;
grant execute on function public.lidera_reorder(text,uuid[],uuid[]) to anon;
