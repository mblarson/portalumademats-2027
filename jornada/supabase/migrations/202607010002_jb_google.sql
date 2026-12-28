-- Complementa o isolamento por auth.uid() das políticas permissivas.
create policy jb_google_profile on public.jb_profiles as restrictive
for all to authenticated using (
 ((select auth.jwt()->'app_metadata'->>'provider') = 'google' or (select auth.jwt()->'app_metadata'->'providers') @> '["google"]'::jsonb)
 and (select auth.jwt()->'amr') @> '[{"method":"oauth"}]'::jsonb
);
create policy jb_google_world on public.jb_worlds as restrictive
for all to authenticated using (
 ((select auth.jwt()->'app_metadata'->>'provider') = 'google' or (select auth.jwt()->'app_metadata'->'providers') @> '["google"]'::jsonb)
 and (select auth.jwt()->'amr') @> '[{"method":"oauth"}]'::jsonb
);
