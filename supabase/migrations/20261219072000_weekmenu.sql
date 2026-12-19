-- Stap 2.6: het weekmenu, één rij per gezin en per dag. Zie docs/DATABASE.md.

create table public.weekmenu (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  datum date not null,
  soort text not null check (soort in ('vis', 'veg', 'kip', 'vlees', 'friet')),
  gerecht_id text references public.gerechten(id) on delete set null,
  vast boolean not null default false,
  glutenvrij_aangepast boolean not null default false,
  op_winkellijst boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gezin_id, datum)
);

comment on table public.weekmenu is 'Het menu, één rij per dag. vast = met de punaise vastgezet: blijft staan bij een nieuw voorstel.';

create index weekmenu_gerecht_id_idx on public.weekmenu (gerecht_id);

create trigger weekmenu_updated_at before update on public.weekmenu
  for each row execute function public.zet_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: alleen het eigen gezin, en alleen gerechten die dat gezin kan zien.
-- ---------------------------------------------------------------------------

alter table public.weekmenu enable row level security;

create policy "gezin leest" on public.weekmenu
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.weekmenu
  for insert to authenticated with check (
    public.is_gezinslid(gezin_id) and (gerecht_id is null or exists (
      select 1 from public.gerechten g
      where g.id = gerecht_id and (g.gezin_id is null or g.gezin_id = weekmenu.gezin_id)
    ))
  );
create policy "gezin wijzigt" on public.weekmenu
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (
    public.is_gezinslid(gezin_id) and (gerecht_id is null or exists (
      select 1 from public.gerechten g
      where g.id = gerecht_id and (g.gezin_id is null or g.gezin_id = weekmenu.gezin_id)
    ))
  );
create policy "gezin wist" on public.weekmenu
  for delete to authenticated using (public.is_gezinslid(gezin_id));

revoke all on public.weekmenu from anon, authenticated;
grant select, delete on public.weekmenu to authenticated;
grant insert (gezin_id, datum, soort, gerecht_id, vast, glutenvrij_aangepast, op_winkellijst) on public.weekmenu to authenticated;
grant update (soort, gerecht_id, vast, glutenvrij_aangepast, op_winkellijst) on public.weekmenu to authenticated;

-- ---------------------------------------------------------------------------
-- Functies (security invoker: de RLS hierboven blijft gelden)
-- ---------------------------------------------------------------------------

-- Bewaart een voorstel in één keer. dagen: [{"datum":"2026-12-21","soort":"vis","gerecht_id":"z","glutenvrij_aangepast":false}]
-- vervang = false vult alleen ontbrekende dagen aan; true vervangt ook bestaande dagen,
-- maar nooit een dag die (intussen) vastgezet is.
create function public.weekmenu_opslaan(gezin uuid, dagen jsonb, vervang boolean) returns void
language sql security invoker set search_path = public as $$
  insert into public.weekmenu as w (gezin_id, datum, soort, gerecht_id, glutenvrij_aangepast)
  select gezin, d.datum, d.soort, d.gerecht_id, coalesce(d.glutenvrij_aangepast, false)
  from jsonb_to_recordset(dagen) as d(datum date, soort text, gerecht_id text, glutenvrij_aangepast boolean)
  on conflict (gezin_id, datum) do update set
    soort = excluded.soort,
    gerecht_id = excluded.gerecht_id,
    glutenvrij_aangepast = excluded.glutenvrij_aangepast,
    op_winkellijst = true
  where vervang and not w.vast;
$$;

-- Wisselt de gerechten van twee dagen, met punaise en winkellijst erbij.
create function public.weekmenu_verwisselen(gezin uuid, dag_a date, dag_b date) returns void
language sql security invoker set search_path = public as $$
  update public.weekmenu w set
    soort = v.soort,
    gerecht_id = v.gerecht_id,
    vast = v.vast,
    glutenvrij_aangepast = v.glutenvrij_aangepast,
    op_winkellijst = v.op_winkellijst
  from public.weekmenu v
  where w.gezin_id = gezin and v.gezin_id = gezin and dag_a <> dag_b
    and ((w.datum = dag_a and v.datum = dag_b) or (w.datum = dag_b and v.datum = dag_a));
$$;

revoke execute on function public.weekmenu_opslaan(uuid, jsonb, boolean) from public, anon;
revoke execute on function public.weekmenu_verwisselen(uuid, date, date) from public, anon;
grant execute on function public.weekmenu_opslaan(uuid, jsonb, boolean) to authenticated;
grant execute on function public.weekmenu_verwisselen(uuid, date, date) to authenticated;

-- Wijzigingen meteen naar de andere toestellen (stap 2.10). RLS geldt ook hier.
alter publication supabase_realtime add table public.weekmenu;
