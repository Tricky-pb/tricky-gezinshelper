-- Stap 4.1: taken, taaksjablonen en activiteiten, en de standaardsjablonen voor elk gezin.
-- Zie docs/DATABASE.md.

create table public.taak_sjablonen (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  titel text not null check (length(trim(titel)) between 1 and 120),
  volgorde smallint not null default 0,
  created_at timestamptz not null default now()
);
create unique index taak_sjablonen_titel_idx on public.taak_sjablonen (gezin_id, lower(titel));

create table public.taken (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  titel text not null check (length(trim(titel)) between 1 and 120),
  dag smallint not null check (dag between 0 and 6),
  week_start date check (extract(isodow from week_start) = 1),
  wie uuid[] not null default '{}',
  herhalend boolean not null default false,
  klaar_week date check (extract(isodow from klaar_week) = 1),
  gewist boolean not null default false,
  created_at timestamptz not null default now(),
  constraint taken_week_of_herhalend check (herhalend = (week_start is null))
);
create index taken_gezin_id_idx on public.taken (gezin_id) where not gewist;

comment on column public.taken.dag is '0 = maandag … 6 = zondag.';
comment on column public.taken.klaar_week is 'Maandag van de week waarin de taak afgevinkt is. Een herhalende taak is open als dit een vroegere week is.';
comment on column public.taken.gewist is 'Zacht gewist: een echte delete meldt Realtime niet per gezin.';

create table public.activiteiten (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  titel text not null check (length(trim(titel)) between 1 and 120),
  datum date not null,
  van time,
  tot time,
  wie uuid[] not null default '{}',
  klaar boolean not null default false,
  gewist boolean not null default false,
  created_at timestamptz not null default now(),
  constraint activiteiten_tot_na_van check (tot is null or van is not null)
);
create index activiteiten_gezin_datum_idx on public.activiteiten (gezin_id, datum) where not gewist;

comment on column public.activiteiten.tot is 'Vroeger dan van = de dag erna (bv. 20:00 – 01:00).';

-- Alleen leden van het eigen gezin in "wie". Security invoker: RLS toont toch alleen het eigen gezin.
create function public.wie_bewaken() returns trigger
language plpgsql set search_path = public as $$
begin
  if exists (
    select 1 from unnest(new.wie) as w(id)
    where not exists (select 1 from public.gezinsleden l where l.id = w.id and l.gezin_id = new.gezin_id)
  ) then
    raise exception 'Onbekend gezinslid';
  end if;
  return new;
end;
$$;
revoke execute on function public.wie_bewaken() from public, anon, authenticated;

create trigger taken_wie before insert or update of wie on public.taken
  for each row execute function public.wie_bewaken();
create trigger activiteiten_wie before insert or update of wie on public.activiteiten
  for each row execute function public.wie_bewaken();

-- RLS: het hele gezin leest, voegt toe, wijzigt en wist.
alter table public.taak_sjablonen enable row level security;
create policy "gezin leest" on public.taak_sjablonen
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.taak_sjablonen
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.taak_sjablonen
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.taak_sjablonen
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.taak_sjablonen from anon, authenticated;
grant select, delete on public.taak_sjablonen to authenticated;

alter table public.taken enable row level security;
create policy "gezin leest" on public.taken
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.taken
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.taken
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.taken
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.taken from anon, authenticated;
grant select, delete on public.taken to authenticated;

alter table public.activiteiten enable row level security;
create policy "gezin leest" on public.activiteiten
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.activiteiten
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.activiteiten
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.activiteiten
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.activiteiten from anon, authenticated;
grant select, delete on public.activiteiten to authenticated;

grant insert (gezin_id, titel, volgorde), update (titel, volgorde) on public.taak_sjablonen to authenticated;
grant insert (gezin_id, titel, dag, week_start, wie, herhalend) on public.taken to authenticated;
grant update (titel, dag, week_start, wie, herhalend, klaar_week, gewist) on public.taken to authenticated;
grant insert (gezin_id, titel, datum, van, tot, wie) on public.activiteiten to authenticated;
grant update (titel, datum, van, tot, wie, klaar, gewist) on public.activiteiten to authenticated;

-- Wat elk nieuw gezin meekrijgt. Alleen voor gezin_maken en migraties.
create function public.gezin_standaarden(g uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.taak_sjablonen (gezin_id, titel, volgorde)
  select g, s.titel, s.nr - 1
  from unnest(array[
    'Hout naar binnen halen', 'Hout klieven', 'Gras maaien', 'Afspraak maken elektricien',
    'Bladeren opruimen', 'Vuilnis buiten zetten', 'Ramen wassen', 'Auto naar garage'
  ]) with ordinality as s(titel, nr)
  on conflict do nothing;
$$;
revoke execute on function public.gezin_standaarden(uuid) from public, anon, authenticated;

create or replace function public.gezin_maken(naam text, leden jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  nieuw_gezin uuid;
  lid jsonb;
  nr int := 0;
  ik_index int;
begin
  if auth.uid() is null then
    raise exception 'Niet ingelogd';
  end if;
  if exists (select 1 from public.gezinsleden where user_id = auth.uid()) then
    raise exception 'Je zit al in een gezin';
  end if;
  if leden is null or jsonb_typeof(leden) <> 'array' or jsonb_array_length(leden) = 0 then
    raise exception 'Geef minstens één gezinslid op';
  end if;
  if jsonb_array_length(leden) > 12 then
    raise exception 'Hoogstens 12 gezinsleden';
  end if;

  select coalesce(min(e.i) - 1, 0) into ik_index
  from jsonb_array_elements(leden) with ordinality as e(v, i)
  where (e.v ->> 'ik')::boolean is true;

  insert into public.gezinnen (naam, uitnodigingscode)
  values (trim(gezin_maken.naam), public.nieuwe_uitnodigingscode())
  returning id into nieuw_gezin;

  for lid in select value from jsonb_array_elements(leden) loop
    insert into public.gezinsleden (gezin_id, user_id, naam, kleur, rol, sport_doel, volgorde)
    values (
      nieuw_gezin,
      case when nr = ik_index then auth.uid() end,
      trim(lid ->> 'naam'),
      coalesce((lid ->> 'kleur')::smallint, (nr % 4)::smallint),
      case when nr = ik_index then 'beheerder' else 'lid' end,
      coalesce((lid ->> 'sport_doel')::smallint, 0),
      nr
    );
    nr := nr + 1;
  end loop;

  perform public.gezin_standaarden(nieuw_gezin);

  return nieuw_gezin;
end;
$$;

-- Gezinnen die al bestaan krijgen de sjablonen ook; de tabel is nieuw, dus er wordt niets overschreven.
select public.gezin_standaarden(id) from public.gezinnen;

alter publication supabase_realtime add table public.taken, public.activiteiten;
