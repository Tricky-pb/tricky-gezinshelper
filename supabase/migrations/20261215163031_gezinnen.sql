-- Stap 1.4: gezinnen en gezinsleden, RLS per gezin, en de functies om een
-- gezin te maken, erbij te komen en de join-pagina te tonen.
-- Zie docs/DATABASE.md.

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------

create table public.gezinnen (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (length(trim(naam)) between 1 and 80),
  uitnodigingscode text not null unique,
  menu_aantallen jsonb not null default '{"vis":2,"veg":2,"kip":1,"vlees":1}'::jsonb,
  glutenvrij boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.gezinnen is 'Een gezin. Alle gezinsdata hangt hieraan via gezin_id.';
comment on column public.gezinnen.uitnodigingscode is 'Code van 10 tekens voor de link /join/<code>. Alleen de beheerder maakt een nieuwe (gezin_code_vernieuwen).';
comment on column public.gezinnen.menu_aantallen is 'Aantal dagen per soort (ma–do, za, zo); vrijdag is altijd friet.';

create table public.gezinsleden (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  user_id uuid unique references auth.users(id) on delete set null,
  naam text not null check (length(trim(naam)) between 1 and 40),
  kleur smallint not null default 0 check (kleur between 0 and 3),
  rol text not null default 'lid' check (rol in ('beheerder', 'lid')),
  sport_doel smallint not null default 0 check (sport_doel between 0 and 14),
  volgorde smallint not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.gezinsleden is 'Leden van een gezin. user_id is leeg voor leden zonder account (kinderen): van hen bewaren we alleen naam en kleur.';

create index gezinsleden_gezin_id_idx on public.gezinsleden (gezin_id);

-- ---------------------------------------------------------------------------
-- Hulpfuncties voor RLS (security definer, zodat de policy op gezinsleden
-- zichzelf niet oproept)
-- ---------------------------------------------------------------------------

create function public.is_gezinslid(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.gezinsleden
    where gezin_id = g and user_id = auth.uid()
  );
$$;

create function public.is_beheerder(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.gezinsleden
    where gezin_id = g and user_id = auth.uid() and rol = 'beheerder'
  );
$$;

-- Willekeurige uitnodigingscode van 10 tekens, zonder tekens die op elkaar
-- lijken (geen 0/O, 1/I). 32 tekens, dus elke byte mod 32 is eerlijk verdeeld.
create function public.nieuwe_uitnodigingscode() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  tekens constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  code text;
begin
  loop
    bytes := extensions.gen_random_bytes(10);
    code := '';
    for i in 0..9 loop
      code := code || substr(tekens, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.gezinnen where uitnodigingscode = code);
  end loop;
  return code;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.gezinnen enable row level security;
alter table public.gezinsleden enable row level security;

-- gezinnen: lezen en wijzigen door leden. Een nieuw gezin maak je met
-- gezin_maken; de code verander je met gezin_code_vernieuwen.
create policy "gezin leest" on public.gezinnen
  for select to authenticated using (public.is_gezinslid(id));
create policy "gezin wijzigt" on public.gezinnen
  for update to authenticated using (public.is_gezinslid(id)) with check (public.is_gezinslid(id));

-- gezinsleden: iedereen in het gezin leest; de beheerder voegt toe, wijzigt
-- en wist; een lid wijzigt zijn eigen rij (naam, kleur, sportdoel).
create policy "gezin leest" on public.gezinsleden
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "beheerder voegt toe" on public.gezinsleden
  for insert to authenticated with check (public.is_beheerder(gezin_id));
create policy "beheerder of zelf wijzigt" on public.gezinsleden
  for update to authenticated
  using (public.is_beheerder(gezin_id) or user_id = auth.uid())
  with check (public.is_gezinslid(gezin_id));
create policy "beheerder wist" on public.gezinsleden
  for delete to authenticated using (public.is_beheerder(gezin_id) and user_id is distinct from auth.uid());

-- Rechten per kolom: de uitnodigingscode, user_id en gezin_id zijn nooit
-- rechtstreeks aan te passen, alleen via de functies hieronder.
revoke all on public.gezinnen from anon, authenticated;
revoke all on public.gezinsleden from anon, authenticated;
grant select on public.gezinnen to authenticated;
grant update (naam, menu_aantallen, glutenvrij) on public.gezinnen to authenticated;
grant select, delete on public.gezinsleden to authenticated;
grant insert (gezin_id, naam, kleur, rol, sport_doel, volgorde) on public.gezinsleden to authenticated;
grant update (naam, kleur, rol, sport_doel, volgorde) on public.gezinsleden to authenticated;

-- Alleen een beheerder verandert de rol, en het gezin houdt altijd minstens
-- één beheerder met een account.
create function public.gezinsleden_rol_bewaken() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.rol is distinct from old.rol then
    if auth.uid() is not null and not public.is_beheerder(old.gezin_id) then
      raise exception 'Alleen de beheerder kan de rol aanpassen';
    end if;
    if old.rol = 'beheerder' and not exists (
      select 1 from public.gezinsleden
      where gezin_id = old.gezin_id and rol = 'beheerder'
        and user_id is not null and id <> old.id
    ) then
      raise exception 'Het gezin heeft minstens één beheerder nodig';
    end if;
  end if;
  return new;
end;
$$;

create trigger gezinsleden_rol_bewaken
  before update of rol on public.gezinsleden
  for each row execute function public.gezinsleden_rol_bewaken();

-- ---------------------------------------------------------------------------
-- Functies voor de app
-- ---------------------------------------------------------------------------

-- Maakt een gezin met zijn leden en koppelt de aanroeper als beheerder.
-- leden: [{"naam":"Patriek","kleur":0,"sport_doel":3,"ik":true}, ...]
-- Het lid met "ik": true is de aanroeper; zonder "ik" is dat het eerste lid.
create function public.gezin_maken(naam text, leden jsonb) returns uuid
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

  -- TODO fase 4 en 5: zet hier de standaard taaksjablonen (fase 4, stap 4.1)
  -- en de standaard sporten, de streak en de beloningen (fase 5, stap 5.1)
  -- klaar zodra die tabellen bestaan. Zie docs/DATABASE.md.

  return nieuw_gezin;
end;
$$;

-- Zoekt het gezin bij de code en koppelt de aanroeper aan het gekozen
-- gezinslid zonder login, of maakt een nieuw lid. Geeft het gezin-id terug.
create function public.gezin_joinen(code text, gezinslid_id uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  gevonden uuid;
  standaard_naam text;
begin
  if auth.uid() is null then
    raise exception 'Niet ingelogd';
  end if;
  if exists (select 1 from public.gezinsleden where user_id = auth.uid()) then
    raise exception 'Je zit al in een gezin';
  end if;

  select id into gevonden from public.gezinnen
  where uitnodigingscode = upper(trim(code));
  if gevonden is null then
    raise exception 'Onbekende uitnodigingscode';
  end if;

  if gezinslid_id is not null then
    update public.gezinsleden
    set user_id = auth.uid()
    where id = gezin_joinen.gezinslid_id and gezin_id = gevonden and user_id is null;
    if not found then
      raise exception 'Dit gezinslid bestaat niet of heeft al een account';
    end if;
  else
    select coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'naam'), ''),
      nullif(split_part(u.email, '@', 1), ''),
      'Nieuw lid'
    ) into standaard_naam
    from auth.users u where u.id = auth.uid();

    insert into public.gezinsleden (gezin_id, user_id, naam, kleur, rol, volgorde)
    select gevonden, auth.uid(), left(coalesce(standaard_naam, 'Nieuw lid'), 40),
           (count(*) % 4)::smallint, 'lid', coalesce(max(volgorde) + 1, 0)
    from public.gezinsleden where gezin_id = gevonden;
  end if;

  return gevonden;
end;
$$;

-- Voor de join-pagina: de gezinsnaam en de leden zonder login (om te kiezen
-- wie je bent). Geeft null terug bij een onbekende code.
create function public.gezin_info(code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'naam', g.naam,
    'leden', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.id, 'naam', l.naam, 'kleur', l.kleur) order by l.volgorde)
      from public.gezinsleden l
      where l.gezin_id = g.id and l.user_id is null
    ), '[]'::jsonb)
  )
  from public.gezinnen g
  where g.uitnodigingscode = upper(trim(code));
$$;

-- Nieuwe uitnodigingscode; alleen voor de beheerder. Geeft de code terug.
create function public.gezin_code_vernieuwen(gezin uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  nieuwe text;
begin
  if not public.is_beheerder(gezin) then
    raise exception 'Alleen de beheerder kan een nieuwe code maken';
  end if;
  nieuwe := public.nieuwe_uitnodigingscode();
  update public.gezinnen set uitnodigingscode = nieuwe where id = gezin;
  return nieuwe;
end;
$$;

-- Functies: niet voor anonieme bezoekers.
revoke execute on function public.is_gezinslid(uuid) from public, anon;
revoke execute on function public.is_beheerder(uuid) from public, anon;
revoke execute on function public.nieuwe_uitnodigingscode() from public, anon, authenticated;
revoke execute on function public.gezinsleden_rol_bewaken() from public, anon, authenticated;
revoke execute on function public.gezin_maken(text, jsonb) from public, anon;
revoke execute on function public.gezin_joinen(text, uuid) from public, anon;
revoke execute on function public.gezin_info(text) from public, anon;
revoke execute on function public.gezin_code_vernieuwen(uuid) from public, anon;

grant execute on function public.is_gezinslid(uuid) to authenticated;
grant execute on function public.is_beheerder(uuid) to authenticated;
grant execute on function public.gezin_maken(text, jsonb) to authenticated;
grant execute on function public.gezin_joinen(text, uuid) to authenticated;
grant execute on function public.gezin_info(text) to authenticated;
grant execute on function public.gezin_code_vernieuwen(uuid) to authenticated;
