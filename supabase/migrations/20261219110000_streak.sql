-- Stap 5.3 en 5.4: weken afsluiten volgens de streak-regels (docs/APP.md), en een beloning kiezen.

-- Het echte werk, met de datum als parameter zodat het te testen is. Niet rechtstreeks op te roepen.
create function public.streak_afsluiten_op(gezin uuid, vandaag date) returns void
language plpgsql security definer set search_path = public as $$
declare
  s public.streaks;
  deze_week date := date_trunc('week', vandaag::timestamp)::date;
  week date;
  doelen int;
  gehaald boolean;
  nodig smallint;
begin
  -- Op slot: twee gsm's die tegelijk openen, sluiten een week maar één keer af.
  select * into s from public.streaks where gezin_id = gezin for update;
  if not found or s.laatste_week >= deze_week - 7 then
    return;
  end if;

  select weken into nodig from public.beloningen where id = s.beloning_id;

  -- Hoogstens 8 weken terug; wat daarvoor kwam, telt niet.
  week := greatest(s.laatste_week + 7, deze_week - 56);
  while week < deze_week loop
    if s.gewonnen_id is null and nodig is not null then
      select count(*), bool_and(d.gedaan >= d.doel) into doelen, gehaald
      from (
        select l.sport_doel as doel, (
          select count(*) from public.sport_logs x
          where x.gezinslid_id = l.id and not x.gewist and x.datum between week and week + 6
        ) as gedaan
        from public.gezinsleden l
        where l.gezin_id = gezin and l.sport_doel > 0
      ) d;

      if doelen > 0 then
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
    gewonnen_id = s.gewonnen_id, bericht = s.bericht, laatste_week = deze_week - 7
  where gezin_id = gezin;
end;
$$;

-- Voor de app: sluit alle voorbije weken af. Doet niets als dat al gebeurd is.
create function public.streak_afsluiten(gezin uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_gezinslid(gezin) then
    raise exception 'Geen toegang';
  end if;
  perform public.streak_afsluiten_op(gezin, (now() at time zone 'Europe/Brussels')::date);
end;
$$;

-- Voor een (nieuwe) beloning gaan: de telling begint opnieuw, en een gewonnen beloning is opgenomen.
create function public.beloning_kiezen(gezin uuid, beloning uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_gezinslid(gezin) then
    raise exception 'Geen toegang';
  end if;
  if not exists (select 1 from public.beloningen where id = beloning and gezin_id = gezin) then
    raise exception 'Onbekende beloning';
  end if;
  -- Eerst de voorbije weken tellen voor de oude beloning, niet voor de nieuwe.
  perform public.streak_afsluiten(gezin);
  update public.streaks set
    beloning_id = beloning, gewonnen_id = null, goed = 0, gemist = 0, reeks = '{}', bericht = null
  where gezin_id = gezin and (beloning_id is distinct from beloning or gewonnen_id is not null);
end;
$$;

revoke execute on function public.streak_afsluiten_op(uuid, date) from public, anon, authenticated;
revoke execute on function public.streak_afsluiten(uuid) from public, anon;
revoke execute on function public.beloning_kiezen(uuid, uuid) from public, anon;
grant execute on function public.streak_afsluiten(uuid) to authenticated;
grant execute on function public.beloning_kiezen(uuid, uuid) to authenticated;
