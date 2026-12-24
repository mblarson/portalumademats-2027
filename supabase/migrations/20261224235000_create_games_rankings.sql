create schema umademats_games;
revoke all on schema umademats_games from public, anon, authenticated;

create table umademats_games.scores (
  id bigint generated always as identity primary key,
  modo text not null check (modo in ('runner', 'flappy')),
  nome text not null check (nome ~ '^[A-Za-z0-9 ]{1,12}$' and btrim(nome) <> ''),
  pontos integer not null check (pontos >= 0),
  criado_em timestamptz not null default now()
);
alter table umademats_games.scores enable row level security;
revoke all on umademats_games.scores from public, anon, authenticated;
create index scores_top on umademats_games.scores (modo, pontos desc, id);

create function public.games_top10(p_modo text)
returns table (nome text, pontos integer)
language sql stable security definer set search_path = ''
as $$
  select s.nome, s.pontos from umademats_games.scores s
  where s.modo = p_modo order by s.pontos desc, s.id limit 10;
$$;

create function public.games_submit(p_modo text, p_nome text, p_pontos integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if p_modo is null or p_modo not in ('runner', 'flappy') or p_pontos is null or p_pontos < 0
     or p_nome is null or btrim(p_nome) = '' or p_nome !~ '^[A-Za-z0-9 ]{1,12}$' then
    raise exception 'Resultado inválido' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(27321, case when p_modo = 'runner' then 1 else 2 end);
  if exists (select 1 from umademats_games.scores
             where modo = p_modo and pontos >= p_pontos limit 1 offset 9) then
    return false;
  end if;
  insert into umademats_games.scores(modo, nome, pontos) values (p_modo, btrim(p_nome), p_pontos);
  return true;
end;
$$;

revoke all on function public.games_top10(text), public.games_submit(text,text,integer) from public, anon, authenticated;
grant execute on function public.games_top10(text), public.games_submit(text,text,integer) to anon, authenticated;
notify pgrst, 'reload schema';
