begin;
-- Falha integralmente em caso de colisão de nomes.
create table public.jb_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (length(display_name) between 1 and 120),
 updated_at timestamptz not null default now()
);
-- Uma linha por mundo liberado. Cada capítulo conserva também o evento de desmarcação.
create table public.jb_worlds (
 user_id uuid not null references auth.users(id) on delete cascade,
 world_id text not null check (world_id <> ''),
 chapters jsonb not null default '{}' check(jsonb_typeof(chapters)='object'),
 completed_stages text[] not null default '{}',
 unlocked_stages text[] not null default '{}',
 rewards text[] not null default '{}',
 travel jsonb check(jsonb_typeof(travel)='object'),
 revision bigint not null default 1 check(revision>0),
 unlocked_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(user_id,world_id)
);
create function public.jb_before_write() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 new.updated_at=clock_timestamp();
 if tg_table_name='jb_worlds' then
  if tg_op='UPDATE' then
   if new.revision<>old.revision+1 or not (new.completed_stages @> old.completed_stages
    and new.unlocked_stages @> old.unlocked_stages and new.rewards @> old.rewards)
    or exists(select 1 from jsonb_object_keys(old.chapters) k where not (new.chapters ? k))
    or (old.travel is not null and new.travel is null)
   then raise exception 'Revisão ou progresso inválido'; end if;
  else
   new.unlocked_at=now();
   new.revision=1;
  end if;
 end if;
 return new;
end $$;
revoke execute on function public.jb_before_write() from public,anon,authenticated;
create trigger jb_profiles_write before insert or update on public.jb_profiles
for each row execute function public.jb_before_write();
create trigger jb_worlds_write before insert or update on public.jb_worlds
for each row execute function public.jb_before_write();
alter table public.jb_profiles enable row level security;
alter table public.jb_worlds enable row level security;
revoke all on public.jb_profiles,public.jb_worlds from public,anon,authenticated;
grant select,insert on public.jb_profiles,public.jb_worlds to authenticated;
grant update(display_name) on public.jb_profiles to authenticated;
grant update(chapters,completed_stages,unlocked_stages,rewards,travel,revision) on public.jb_worlds to authenticated;
create policy jb_own_profile on public.jb_profiles for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy jb_own_world on public.jb_worlds for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
