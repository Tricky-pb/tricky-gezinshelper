-- Stap 6.7: een gehaalde week telt meteen mee in de streak (docs/APP.md).
-- De lopende week wordt niet opgeslagen maar berekend: in de app (streakMetWeek) en hier bij het kiezen van een
-- beloning. Zo telt een week nooit twee keer, en valt ze vanzelf terug als iemand een sport uitvinkt.

alter table public.streaks add column startweek date;
comment on column public.streaks.startweek is 'Maandag van de week waarin het gezin midden in de week begon (= laatste_week). Die week telt alleen mee als ze gehaald is. Leeg zodra ze afgesloten is.';

-- Gezinnen die deze week begonnen zijn en nog niets geteld hebben. De andere kolommen blijven zoals ze zijn.
update public.streaks set startweek = laatste_week
where laatste_week = date '2026-12-14' and goed = 0 and gemist = 0 and beste = 0 and reeks = '{}' and gewonnen_id is null;

create or replace function public.gezin_standaard_sport(g uuid) returns void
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
  -- Begin je midden in een week, dan telt die alleen mee als ze gehaald is; vanaf maandag telt een misser ook.
  insert into public.streaks (gezin_id, beloning_id, laatste_week, startweek)
  values (g, eerste, date_trunc('week', (vandaag - 1)::timestamp)::date, case when extract(isodow from vandaag) > 1 then date_trunc('week', vandaag::timestamp)::date end)
  on conflict do nothing;
end;
$$;

-- Haalde iedereen met een doel zijn weekdoel? null = niemand heeft een doel. Niet rechtstreeks op te roepen.
create function public.streak_week_gehaald(gezin uuid, week date) returns boolean
language sql stable security definer set search_path = public as $$
  select bool_and(l.sport_doel <= (
    select count(*) from public.sport_logs x
    where x.gezinslid_id = l.id and not x.gewist and x.datum between week and week + 6
  ))
  from public.gezinsleden l
  where l.gezin_id = gezin and l.sport_doel > 0;
$$;

create or replace function public.streak_afsluiten_op(gezin uuid, vandaag date) returns void
language plpgsql security definer set search_path = public as $$
declare
  s public.streaks;
  deze_week date := date_trunc('week', vandaag::timestamp)::date;
  week date;
  gehaald boolean;
  nodig smallint;
begin
  -- Op slot: twee gsm's die tegelijk openen, sluiten een week maar één keer af.
  select * into s from public.streaks where gezin_id = gezin for update;
  if not found or coalesce(s.startweek, s.laatste_week + 7) >= deze_week then
    return;
  end if;

  select weken into nodig from public.beloningen where id = s.beloning_id;

  -- Hoogstens 8 weken terug; wat daarvoor kwam, telt niet.
  week := greatest(coalesce(s.startweek, s.laatste_week + 7), deze_week - 56);
  while week < deze_week loop
    if s.gewonnen_id is null and nodig is not null then
      gehaald := public.streak_week_gehaald(gezin, week);
      -- De startweek telt alleen als ze gehaald is, nooit als misser.
      if gehaald or (not gehaald and week is distinct from s.startweek) then
        s.bericht := null;
        s.reeks := s.reeks || gehaald;
        if gehaald then
          s.goed := s.goed + 1;
        else
          s.gemist := s.gemist + 1;
        end if;
        s.beste := greatest(s.beste, s.goed);

        if s.gemist > s.max_gemist then
          s.goed := 0;
          s.gemist := 0;
          s.reeks := '{}';
          s.bericht := 'De streak is gebroken. Jullie beginnen opnieuw.';
        elsif s.goed >= nodig then
          s.gewonnen_id := s.beloning_id;
        end if;
      end if;
    end if;
    week := week + 7;
  end loop;

  update public.streaks set
    goed = s.goed, gemist = s.gemist, reeks = s.reeks, beste = s.beste,
    gewonnen_id = s.gewonnen_id, bericht = s.bericht, laatste_week = deze_week - 7, startweek = null
  where gezin_id = gezin;
end;
$$;

-- Het echte werk van beloning_kiezen, met de datum als parameter. Niet rechtstreeks op te roepen.
create function public.beloning_kiezen_op(gezin uuid, beloning uuid, vandaag date) returns void
language plpgsql security definer set search_path = public as $$
declare
  s public.streaks;
  deze_week date := date_trunc('week', vandaag::timestamp)::date;
  nodig smallint;
begin
  if not exists (select 1 from public.beloningen where id = beloning and gezin_id = gezin) then
    raise exception 'Onbekende beloning';
  end if;
  -- Eerst de voorbije weken tellen voor de oude beloning, niet voor de nieuwe.
  perform public.streak_afsluiten_op(gezin, vandaag);
  select * into s from public.streaks where gezin_id = gezin for update;
  select weken into nodig from public.beloningen where id = s.beloning_id;

  -- Is de oude beloning gewonnen met de lopende week, dan is die week opgebruikt: ze telt niet ook voor de nieuwe.
  if s.gewonnen_id is null and s.goed + 1 >= nodig
    and (s.laatste_week < deze_week or s.startweek = deze_week)
    and public.streak_week_gehaald(gezin, deze_week)
  then
    s.gewonnen_id := s.beloning_id;
    s.beste := greatest(s.beste, s.goed + 1);
    s.laatste_week := deze_week;
    s.startweek := null;
  end if;

  update public.streaks set
    beloning_id = beloning, gewonnen_id = null, goed = 0, gemist = 0, reeks = '{}', bericht = null,
    beste = s.beste, laatste_week = s.laatste_week, startweek = s.startweek
  where gezin_id = gezin and (s.beloning_id is distinct from beloning or s.gewonnen_id is not null);
end;
$$;

create or replace function public.beloning_kiezen(gezin uuid, beloning uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_gezinslid(gezin) then
    raise exception 'Geen toegang';
  end if;
  perform public.beloning_kiezen_op(gezin, beloning, (now() at time zone 'Europe/Brussels')::date);
end;
$$;

revoke execute on function public.streak_week_gehaald(uuid, date) from public, anon, authenticated;
revoke execute on function public.beloning_kiezen_op(uuid, uuid, date) from public, anon, authenticated;
