-- Stap 5.1: sporten, sportlogs, beloningen en de streak, met de standaarden voor elk gezin.
-- Zie docs/DATABASE.md en docs/APP.md (Sport en streak).

create table public.sporten (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  naam text not null check (length(trim(naam)) between 1 and 60),
  volgorde smallint not null default 0,
  gewist boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index sporten_naam_idx on public.sporten (gezin_id, lower(naam)) where not gewist;

create table public.sport_logs (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  gezinslid_id uuid not null references public.gezinsleden(id) on delete cascade,
  datum date not null,
  sport_id uuid references public.sporten(id) on delete set null,
  gewist boolean not null default false,
  created_at timestamptz not null default now(),
  unique (gezinslid_id, datum, sport_id)
);
create index sport_logs_gezin_datum_idx on public.sport_logs (gezin_id, datum) where not gewist;

create table public.beloningen (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  emoji text not null default '⭐' check (length(emoji) between 1 and 16),
  naam text not null check (length(trim(naam)) between 1 and 60),
  weken smallint not null check (weken between 1 and 12),
  volgorde smallint not null default 0,
  created_at timestamptz not null default now()
);
create index beloningen_gezin_id_idx on public.beloningen (gezin_id);

create table public.streaks (
  gezin_id uuid primary key references public.gezinnen(id) on delete cascade,
  max_gemist smallint not null default 2 check (max_gemist between 0 and 4),
  -- no action: een beloning waar jullie voor gaan of die gewonnen is, kan je niet wissen.
  beloning_id uuid references public.beloningen(id),
  goed smallint not null default 0,
  gemist smallint not null default 0,
  reeks boolean[] not null default '{}',
  gewonnen_id uuid references public.beloningen(id),
  beste smallint not null default 0,
  laatste_week date not null check (extract(isodow from laatste_week) = 1),
  bericht text
);

comment on table public.streaks is 'De streak van het gezin. Tellen en afsluiten gebeurt alleen in databasefuncties.';
comment on column public.streaks.laatste_week is 'Maandag van de laatst afgesloten week.';

-- Het gezinslid en de sport moeten bij hetzelfde gezin horen.
create function public.sport_log_bewaken() returns trigger
language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.gezinsleden where id = new.gezinslid_id and gezin_id = new.gezin_id) then
    raise exception 'Onbekend gezinslid';
  end if;
  if new.sport_id is not null and not exists (select 1 from public.sporten where id = new.sport_id and gezin_id = new.gezin_id) then
    raise exception 'Onbekende sport';
  end if;
  return new;
end;
$$;
revoke execute on function public.sport_log_bewaken() from public, anon, authenticated;
create trigger sport_logs_bewaken before insert on public.sport_logs
  for each row execute function public.sport_log_bewaken();

alter table public.sporten enable row level security;
create policy "gezin leest" on public.sporten
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.sporten
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.sporten
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.sporten
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.sporten from anon, authenticated;
grant select, delete on public.sporten to authenticated;

alter table public.sport_logs enable row level security;
create policy "gezin leest" on public.sport_logs
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.sport_logs
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.sport_logs
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.sport_logs
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.sport_logs from anon, authenticated;
grant select, delete on public.sport_logs to authenticated;

alter table public.beloningen enable row level security;
create policy "gezin leest" on public.beloningen
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.beloningen
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.beloningen
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.beloningen
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.beloningen from anon, authenticated;
grant select, delete on public.beloningen to authenticated;

-- De streak lezen mag; zelf aanpassen alleen hoeveel weken je mag missen.
alter table public.streaks enable row level security;
create policy "gezin leest" on public.streaks
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.streaks
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
revoke all on public.streaks from anon, authenticated;
grant select, update (max_gemist) on public.streaks to authenticated;

grant insert (gezin_id, naam, volgorde), update (naam, volgorde, gewist) on public.sporten to authenticated;
grant insert (gezin_id, gezinslid_id, datum, sport_id, gewist), update (gewist) on public.sport_logs to authenticated;
grant insert (gezin_id, emoji, naam, weken, volgorde), update (emoji, naam, weken, volgorde) on public.beloningen to authenticated;

-- Sport afvinken of terug uitzetten, in één keer.
create function public.sport_loggen(gezin uuid, gezinslid uuid, sport uuid, dag date, gedaan boolean) returns void
language sql security invoker set search_path = public as $$
  insert into public.sport_logs (gezin_id, gezinslid_id, sport_id, datum, gewist)
  values (gezin, gezinslid, sport, dag, not gedaan)
  on conflict (gezinslid_id, datum, sport_id) do update set gewist = excluded.gewist;
$$;
revoke execute on function public.sport_loggen(uuid, uuid, uuid, date, boolean) from public, anon;
grant execute on function public.sport_loggen(uuid, uuid, uuid, date, boolean) to authenticated;

-- Standaard sporten, beloningen en een streak, alleen waar nog niets staat.
create function public.gezin_standaard_sport(g uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  vandaag date := (now() at time zone 'Europe/Brussels')::date;
  eerste uuid;
begin
  if not exists (select 1 from public.sporten where gezin_id = g) then
    insert into public.sporten (gezin_id, naam, volgorde)
    select g, s.naam, s.nr - 1
    from unnest(array['Crosstrainen', 'Rugoefeningen', 'Badminton', 'Dansen', 'Roeien', 'Wandelen', 'Fietsen', 'Boksen', 'Pingpong'])
      with ordinality as s(naam, nr);
  end if;
  if not exists (select 1 from public.beloningen where gezin_id = g) then
    insert into public.beloningen (gezin_id, emoji, naam, weken, volgorde) values
      (g, '🍣', 'Sushi-avond', 5, 0),
      (g, '🎳', 'Bowling', 5, 1),
      (g, '🎬', 'Film-avond', 4, 2),
      (g, '🏰', 'Maand Disney+', 6, 3),
      (g, '📺', 'Maand Netflix', 6, 4);
  end if;
  select id into eerste from public.beloningen where gezin_id = g order by volgorde, created_at limit 1;
  -- Begin je midden in een week, dan telt die nog niet mee; op maandag wel.
  insert into public.streaks (gezin_id, beloning_id, laatste_week)
  values (g, eerste, date_trunc('week', (vandaag - 1)::timestamp)::date)
  on conflict do nothing;
end;
$$;
revoke execute on function public.gezin_standaard_sport(uuid) from public, anon, authenticated;

create or replace function public.gezin_standaarden(g uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.taak_sjablonen (gezin_id, titel, volgorde)
  select g, s.titel, s.nr - 1
  from unnest(array[
    'Hout naar binnen halen', 'Hout klieven', 'Gras maaien', 'Afspraak maken elektricien',
    'Bladeren opruimen', 'Vuilnis buiten zetten', 'Ramen wassen', 'Auto naar garage'
  ]) with ordinality as s(titel, nr)
  on conflict do nothing;
  select public.gezin_standaard_sport(g);
$$;

-- Gezinnen die al bestaan: alleen het nieuwe deel, zodat gewiste taaksjablonen niet terugkomen.
select public.gezin_standaard_sport(id) from public.gezinnen;

alter publication supabase_realtime add table public.sport_logs, public.streaks;
