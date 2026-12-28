-- Somente leitura. Confira também os nomes das funções antes da instalação.
select table_schema,table_name,column_name,data_type from information_schema.columns
where table_schema='public' order by table_name,ordinal_position;
select tablename,rowsecurity from pg_tables where schemaname='public';
select * from pg_policies where schemaname='public';
select routine_name from information_schema.routines where routine_schema='public';
