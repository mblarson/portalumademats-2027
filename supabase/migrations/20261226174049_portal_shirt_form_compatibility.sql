-- The short form collects the source of the request before size and color are chosen.
alter table public.pedidos_camisetas
  add column origem text,
  alter column cor set default 'A definir',
  alter column tamanho set default 'A definir';
alter policy portal_shirt on public.pedidos_camisetas with check (
  status = 'pendente' and quantidade > 0 and length(btrim(nome_completo)) > 0
  and length(btrim(telefone)) > 0
  and ((cor <> 'A definir' and tamanho <> 'A definir') or coalesce(length(btrim(origem)),0)>0)
);

-- Roll back both sample submissions, even on a successful test.
do $$
begin
  begin
    set local role anon;
    insert into public.pedidos_camisetas(nome_completo,telefone,origem,status)
      values ('Teste interno','00000000000','portal','pendente');
    insert into public.pedidos_camisetas(nome_completo,telefone,cor,tamanho,quantidade,status)
      values ('Teste interno','00000000000','AZUL','M',1,'pendente');
    raise exception using errcode='ZA001',message='rollback samples';
  exception when sqlstate 'ZA001' then null;
  end;
end $$;
