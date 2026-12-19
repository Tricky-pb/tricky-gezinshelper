-- Stap 3.1: de winkellijst. De lijst zelf komt uit het weekmenu (src/lib/winkellijst);
-- deze tabel bewaart alleen wat al in huis is en de eigen items. Zie docs/DATABASE.md.

create table public.winkellijst_items (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  -- Ingrediënt uit het menu: de dag en "<gerecht_id>:<ingrediënt>". Eigen item: allebei leeg.
  datum date,
  sleutel text check (length(sleutel) between 1 and 400),
  tekst text not null check (length(trim(tekst)) between 1 and 400),
  in_huis boolean not null default false,
  -- Eigen items wissen we eerst zacht: een echte delete meldt Realtime niet per gezin.
  gewist boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint winkellijst_menu_of_eigen check ((datum is null) = (sleutel is null)),
  unique (gezin_id, datum, sleutel)
);

comment on table public.winkellijst_items is 'Vinkjes (in huis) bij ingrediënten uit het weekmenu, en eigen items van het gezin.';

create trigger winkellijst_items_updated_at before update on public.winkellijst_items
  for each row execute function public.zet_updated_at();

alter table public.winkellijst_items enable row level security;

create policy "gezin leest" on public.winkellijst_items
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.winkellijst_items
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.winkellijst_items
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.winkellijst_items
  for delete to authenticated using (public.is_gezinslid(gezin_id));

revoke all on public.winkellijst_items from anon, authenticated;
grant select, delete on public.winkellijst_items to authenticated;
grant insert (gezin_id, datum, sleutel, tekst, in_huis) on public.winkellijst_items to authenticated;
grant update (datum, tekst, in_huis, gewist) on public.winkellijst_items to authenticated;

-- Zet ingrediënten uit het menu op "in huis" of terug op de lijst, in één keer.
-- items: [{"datum":"2026-12-21","sleutel":"z:2 stronken prei","tekst":"2 stronken prei"}]
create function public.winkellijst_vinken(gezin uuid, items jsonb, in_huis boolean) returns void
language sql security invoker set search_path = public as $$
  insert into public.winkellijst_items as w (gezin_id, datum, sleutel, tekst, in_huis)
  select distinct on (i.datum, i.sleutel) gezin, i.datum, i.sleutel, i.tekst, winkellijst_vinken.in_huis
  from jsonb_to_recordset(items) as i(datum date, sleutel text, tekst text)
  where i.datum is not null and i.sleutel is not null
  on conflict (gezin_id, datum, sleutel) do update set in_huis = excluded.in_huis;
$$;

revoke execute on function public.winkellijst_vinken(uuid, jsonb, boolean) from public, anon;
grant execute on function public.winkellijst_vinken(uuid, jsonb, boolean) to authenticated;

-- Twee dagen van het menu wisselen: de vinkjes verhuizen mee met hun gerecht.
create or replace function public.weekmenu_verwisselen(gezin uuid, dag_a date, dag_b date) returns void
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

  -- Staat hetzelfde ingrediënt van hetzelfde gerecht op beide dagen, dan blijft het staan.
  update public.winkellijst_items w set
    datum = case when w.datum = dag_a then dag_b else dag_a end
  where w.gezin_id = gezin and dag_a <> dag_b and w.datum in (dag_a, dag_b)
    and not exists (
      select 1 from public.winkellijst_items x
      where x.gezin_id = gezin and x.sleutel = w.sleutel and x.datum in (dag_a, dag_b) and x.datum <> w.datum
    );
$$;

alter publication supabase_realtime add table public.winkellijst_items;
