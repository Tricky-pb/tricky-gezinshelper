-- Stap 2.1: gerechten (standaard en eigen) en de voorkeuren per gezin.
-- Zie docs/DATABASE.md. De standaardgerechten zelf staan in supabase/seed.sql.

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------

create table public.gerechten (
  id text primary key default ('c_' || gen_random_uuid()),
  gezin_id uuid references public.gezinnen(id) on delete cascade,
  naam text not null check (length(trim(naam)) between 1 and 120),
  soort text not null check (soort in ('vis', 'veg', 'kip', 'vlees', 'friet')),
  emoji text not null default '🍽️' check (length(emoji) between 1 and 16),
  foto_path text,
  bereidingstijd_min integer check (bereidingstijd_min between 1 and 1440),
  glutenvrij boolean not null default false,
  glutenvrij_alternatief text check (length(glutenvrij_alternatief) <= 300),
  ingredienten text[] not null default '{}' check (cardinality(ingredienten) <= 60),
  stappen text[] not null default '{}' check (cardinality(stappen) <= 60),
  bron text check (length(bron) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Eigen gerechten: altijd een id die met c_ begint en een foto in de map van het gezin.
  constraint gerechten_eigen_id check (gezin_id is null or id like 'c\_%'),
  constraint gerechten_eigen_foto check (
    gezin_id is null or foto_path is null or foto_path like gezin_id::text || '/%'
  )
);

comment on table public.gerechten is 'Gerechten. gezin_id leeg = standaardgerecht voor iedereen (alleen via seed.sql), anders een eigen gerecht van dat gezin.';

create index gerechten_gezin_id_idx on public.gerechten (gezin_id);

create table public.gerecht_voorkeuren (
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  gerecht_id text not null references public.gerechten(id) on delete cascade,
  favoriet boolean not null default false,
  frequentie text not null default 'm' check (frequentie in ('2w', 'm', 's')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (gezin_id, gerecht_id)
);

comment on table public.gerecht_voorkeuren is 'Favoriet en frequentie van een gerecht, per gezin. Geen rij = geen favoriet, maandelijks.';

create index gerecht_voorkeuren_gerecht_id_idx on public.gerecht_voorkeuren (gerecht_id);

-- updated_at bijhouden, ook voor latere tabellen.
create function public.zet_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.zet_updated_at() from public, anon, authenticated;

create trigger gerechten_updated_at before update on public.gerechten
  for each row execute function public.zet_updated_at();
create trigger gerecht_voorkeuren_updated_at before update on public.gerecht_voorkeuren
  for each row execute function public.zet_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.gerechten enable row level security;
alter table public.gerecht_voorkeuren enable row level security;

create policy "standaard of eigen gezin leest" on public.gerechten
  for select to authenticated using (gezin_id is null or public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.gerechten
  for insert to authenticated with check (gezin_id is not null and public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.gerechten
  for update to authenticated
  using (gezin_id is not null and public.is_gezinslid(gezin_id))
  with check (gezin_id is not null and public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.gerechten
  for delete to authenticated using (gezin_id is not null and public.is_gezinslid(gezin_id));

-- Een voorkeur mag alleen gaan over een gerecht dat het gezin zelf kan zien.
create policy "gezin leest" on public.gerecht_voorkeuren
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.gerecht_voorkeuren
  for insert to authenticated with check (
    public.is_gezinslid(gezin_id) and exists (
      select 1 from public.gerechten g
      where g.id = gerecht_id and (g.gezin_id is null or g.gezin_id = gerecht_voorkeuren.gezin_id)
    )
  );
create policy "gezin wijzigt" on public.gerecht_voorkeuren
  for update to authenticated
  using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.gerecht_voorkeuren
  for delete to authenticated using (public.is_gezinslid(gezin_id));

-- Rechten per kolom: id en gezin_id veranderen nooit na het toevoegen.
revoke all on public.gerechten from anon, authenticated;
revoke all on public.gerecht_voorkeuren from anon, authenticated;
grant select, delete on public.gerechten to authenticated;
grant insert (gezin_id, naam, soort, emoji, foto_path, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron)
  on public.gerechten to authenticated;
grant update (naam, soort, emoji, foto_path, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron)
  on public.gerechten to authenticated;
grant select, delete on public.gerecht_voorkeuren to authenticated;
grant insert (gezin_id, gerecht_id, favoriet, frequentie) on public.gerecht_voorkeuren to authenticated;
grant update (favoriet, frequentie) on public.gerecht_voorkeuren to authenticated;
