-- Stap 6.8: een gezin kan ook een standaardgerecht aanpassen, zonder dat andere gezinnen dat zien.
-- Het gerecht houdt zijn id, dus weekmenu, winkellijst, hartjes en frequenties blijven werken.
-- Zie docs/DATABASE.md. De foto staat apart, in gerecht_voorkeuren.foto_path.

create table public.gerecht_aanpassingen (
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  gerecht_id text not null references public.gerechten(id) on delete cascade,
  naam text not null check (length(trim(naam)) between 1 and 120),
  soort text not null check (soort in ('vis', 'veg', 'kip', 'vlees', 'friet')),
  emoji text not null check (length(emoji) between 1 and 16),
  bereidingstijd_min integer check (bereidingstijd_min between 1 and 1440),
  glutenvrij boolean not null,
  glutenvrij_alternatief text check (length(glutenvrij_alternatief) <= 300),
  ingredienten text[] not null check (cardinality(ingredienten) <= 60),
  stappen text[] not null check (cardinality(stappen) <= 60),
  bron text check (length(bron) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (gezin_id, gerecht_id)
);

comment on table public.gerecht_aanpassingen is 'De eigen versie van een gezin van een standaardgerecht. Geen rij = het origineel. Eigen gerechten (c_...) passen we rechtstreeks aan in gerechten.';

create index gerecht_aanpassingen_gerecht_id_idx on public.gerecht_aanpassingen (gerecht_id);

create trigger gerecht_aanpassingen_updated_at before update on public.gerecht_aanpassingen
  for each row execute function public.zet_updated_at();

alter table public.gerecht_aanpassingen enable row level security;

create policy "gezin leest" on public.gerecht_aanpassingen
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.gerecht_aanpassingen
  for insert to authenticated with check (
    public.is_gezinslid(gezin_id)
    and exists (select 1 from public.gerechten g where g.id = gerecht_id and g.gezin_id is null)
  );
create policy "gezin wijzigt" on public.gerecht_aanpassingen
  for update to authenticated
  using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.gerecht_aanpassingen
  for delete to authenticated using (public.is_gezinslid(gezin_id));

revoke all on public.gerecht_aanpassingen from anon, authenticated;
grant select, delete on public.gerecht_aanpassingen to authenticated;
grant insert (gezin_id, gerecht_id, naam, soort, emoji, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron)
  on public.gerecht_aanpassingen to authenticated;
grant update (naam, soort, emoji, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron)
  on public.gerecht_aanpassingen to authenticated;
