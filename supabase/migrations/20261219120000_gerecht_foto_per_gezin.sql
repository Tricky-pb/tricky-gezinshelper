-- Stap 6.2: een gezin kan de foto van een standaardgerecht vervangen, zonder dat andere gezinnen dat zien.
-- Zie docs/DATABASE.md.

alter table public.gerecht_voorkeuren
  add column foto_path text
  constraint gerecht_voorkeuren_foto_eigen_map check (foto_path like gezin_id::text || '/%');

comment on column public.gerecht_voorkeuren.foto_path is 'Eigen foto van dit gezin bij een standaardgerecht: pad in bucket gerechten. Leeg = de standaardfoto.';

grant insert (foto_path), update (foto_path) on public.gerecht_voorkeuren to authenticated;
