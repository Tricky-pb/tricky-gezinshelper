# Tricky Gezinshelper – database

Eén Supabase-project ("tricky-gezinshelper", regio West EU, Ierland, eu-west-1), alleen voor deze app. Dit bestand beschrijft het doel van de database. De migraties in `supabase/migrations` zijn de waarheid: werk dit bestand bij na elke migratie.

## Hoe de data in elkaar zit

```
auth.users ──► gezinsleden ◄── gezinnen ──┬── weekmenu ──► gerechten (standaard of eigen)
 (login)      (naam, kleur)   (instellingen)├── gerecht_voorkeuren
                                           ├── winkellijst_items
                                           ├── taken, taak_sjablonen
                                           ├── activiteiten
                                           └── sporten, sport_logs, streaks, beloningen
```

- Alles hoort bij een **gezin**. Een login (`auth.users`) is gekoppeld aan een gezinslid. Een gezinslid zonder login kan (kinderen).
- Eén gebruiker hoort in de eerste versie bij één gezin.

## Algemene afspraken

- Primaire sleutel: `id uuid primary key default gen_random_uuid()` (behalve `gerechten`, zie daar).
- Gezinsdata heeft `gezin_id uuid not null references public.gezinnen(id) on delete cascade`.
- Elke tabel heeft `created_at timestamptz not null default now()`; tabellen die je aanpast ook `updated_at`.
- Datums in `date` (Belgische kalenderdag), uren in `time`, duur in minuten (`integer`).
- Een gezinslid wordt aangeduid met `gezinslid_id` (uuid), niet met een volgnummer zoals in de demo.
- **RLS aan op elke tabel.** Standaardregel voor gezinsdata:

```sql
create function public.is_gezinslid(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.gezinsleden
    where gezin_id = g and user_id = auth.uid()
  );
$$;

alter table public.taken enable row level security;

create policy "gezin leest"     on public.taken for select using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.taken for insert with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt"   on public.taken for update using (public.is_gezinslid(gezin_id));
create policy "gezin wist"      on public.taken for delete using (public.is_gezinslid(gezin_id));
```

- Anonieme bezoekers hebben nergens toegang. Uitnodigen loopt via een functie (zie `gezin_joinen`).

---

## Gezin

### `gezinnen`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `naam` | text | bv. "Gezin Bleys" |
| `uitnodigingscode` | text, unique | Willekeurige code van 10 tekens voor de link `/join/<code>`; opnieuw te maken door de beheerder |
| `menu_aantallen` | jsonb, default `{"vis":2,"veg":2,"kip":1,"vlees":1}` | Hoeveel dagen per soort (maandag–donderdag, zaterdag, zondag); vrijdag is altijd friet |
| `glutenvrij` | boolean, default false | Alleen gerechten die glutenvrij zijn of een alternatief hebben |
| `created_at` | timestamptz | |

RLS: lezen en wijzigen als `is_gezinslid(id)`; wijzigen van de code alleen door een beheerder. Een nieuw gezin maak je via `gezin_maken`, niet met een gewone insert.

### `gezinsleden`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `user_id` | uuid, nullable, unique, FK → `auth.users(id)` on delete set null | Login van dit gezinslid; leeg voor kinderen zonder account |
| `naam` | text | bv. "Patriek" |
| `kleur` | smallint, 0–3 | Index in de vier gezinskleuren (blauw, roze, oranje, turquoise, zie `docs/APP.md`) |
| `rol` | text, check in (`beheerder`, `lid`), default `lid` | De beheerder mag leden en de uitnodigingscode beheren |
| `sport_doel` | smallint, default 0 | Aantal keer sporten per week (0 = doet niet mee aan de streak) |
| `volgorde` | smallint | Volgorde in de lijsten |
| `created_at` | timestamptz | |

### Functies

- `gezin_maken(naam text, leden jsonb) returns uuid` – security definer. Maakt het gezin, een uitnodigingscode, de gezinsleden, koppelt de aanroeper als beheerder, en zet de standaard taaksjablonen, sporten, streak en beloningen klaar.
- `gezin_joinen(code text, gezinslid_id uuid default null) returns uuid` – security definer. Zoekt het gezin bij de code, koppelt `auth.uid()` aan het gekozen gezinslid zonder login (of maakt een nieuw lid). Faalt als de gebruiker al in een gezin zit.
- `gezin_info(code text)` – security definer, voor de join-pagina: geeft alleen de gezinsnaam en de namen van de leden zonder login terug.

---

## Gerechten

### `gerechten`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | text, PK | Standaardgerechten houden de id uit de demo (`z`, `k`, `q1` …); eigen gerechten krijgen `c_<uuid>` |
| `gezin_id` | uuid, nullable | `null` = standaardgerecht voor iedereen, anders eigen gerecht van een gezin |
| `naam` | text | |
| `soort` | text, check in (`vis`, `veg`, `kip`, `vlees`, `friet`) | `friet` = vrijdaggerecht |
| `emoji` | text | Reserve als er geen foto is |
| `foto_path` | text, nullable | Standaard: `/gerechten/<id>.jpg` in `public/`; eigen: pad in Storage-bucket `gerechten` |
| `bereidingstijd_min` | integer, nullable | |
| `glutenvrij` | boolean | |
| `glutenvrij_alternatief` | text, nullable | bv. "Spaghetti vervangen door rode linzenspaghetti" |
| `ingredienten` | text[] | Eén ingrediënt per element |
| `stappen` | text[] | Eén stap per element |
| `bron` | text, nullable | bv. "Colruyt" |
| `created_at` | timestamptz | |

RLS: lezen als `gezin_id is null or is_gezinslid(gezin_id)`; toevoegen, wijzigen en wissen alleen als `gezin_id is not null and is_gezinslid(gezin_id)`.
Storage-bucket `gerechten` is privé; bestanden onder `<gezin_id>/`, alleen leesbaar en schrijfbaar voor leden van dat gezin.

### `gerecht_voorkeuren`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `gezin_id` | uuid | |
| `gerecht_id` | text, FK → `gerechten.id` on delete cascade | |
| `favoriet` | boolean, default false | |
| `frequentie` | text, check in (`2w`, `m`, `s`), default `m` | Elke 2 weken, maandelijks, sporadisch (gewicht 6, 3, 1 in het algoritme) |

PK `(gezin_id, gerecht_id)`.

### `weekmenu`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `datum` | date | Eén rij per dag |
| `soort` | text | De soort die het algoritme koos voor die dag |
| `gerecht_id` | text, nullable, FK → `gerechten.id` on delete set null | |
| `vast` | boolean, default false | Vastgezet met de punaise: blijft staan bij een nieuw voorstel |
| `glutenvrij_aangepast` | boolean, default false | Toon de glutenvrije aanpassing |
| `op_winkellijst` | boolean, default true | |
| `updated_at` | timestamptz | |

Unique `(gezin_id, datum)`. Realtime aan.

### `winkellijst_items`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `week_start` | date | Maandag van de week |
| `sleutel` | text | Voor ingrediënten uit het menu: `<gerecht_id>:<index>`; leeg voor eigen items |
| `tekst` | text | Het ingrediënt of eigen item |
| `afdeling` | text, nullable | `groenten`, `vlees_vis`, `zuivel`, `overig` (berekend, zie `docs/APP.md`) |
| `in_huis` | boolean, default false | Afgevinkt |
| `eigen` | boolean, default false | Zelf toegevoegd, niet uit een recept |
| `updated_at` | timestamptz | |

Unique `(gezin_id, week_start, sleutel)` waar `sleutel` niet leeg is. Realtime aan.

---

## Taken en agenda

### `taak_sjablonen`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `titel` | text | bv. "Hout naar binnen halen" |
| `volgorde` | smallint | |

### `taken`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `titel` | text | |
| `dag` | smallint, 0–6 | Maandag = 0 |
| `week_start` | date, nullable | Leeg bij een herhalende taak |
| `wie` | uuid[] | Gezinsleden |
| `herhalend` | boolean, default false | Elke week opnieuw open |
| `klaar_week` | date, nullable | Maandag van de week waarin de taak afgevinkt is; een herhalende taak is open als `klaar_week` niet deze week is |
| `created_at` | timestamptz | |

### `activiteiten`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `titel` | text | |
| `datum` | date | |
| `van` | time, nullable | |
| `tot` | time, nullable | |
| `wie` | uuid[] | |
| `klaar` | boolean, default false | |
| `created_at` | timestamptz | |

---

## Sport

### `sporten`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `naam` | text | Standaard: Crosstrainen, Rugoefeningen, Badminton, Dansen, Roeien, Wandelen, Fietsen, Boksen, Pingpong |
| `volgorde` | smallint | |

### `sport_logs`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `gezinslid_id` | uuid, FK → `gezinsleden.id` on delete cascade | |
| `datum` | date | |
| `sport_id` | uuid, nullable, FK → `sporten.id` on delete set null | |
| `created_at` | timestamptz | |

Unique `(gezinslid_id, datum, sport_id)`.

### `streaks`

Eén rij per gezin.

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `gezin_id` | uuid, PK | |
| `nodig` | smallint, default 5 | Reserve; het aantal weken komt uit de gekozen beloning |
| `max_gemist` | smallint, default 2 | Zoveel weken mag je missen; één meer en de streak breekt |
| `beloning_id` | uuid, nullable | De beloning waar jullie nu voor gaan |
| `goed` | smallint, default 0 | Weken waarin iedereen zijn doel haalde |
| `gemist` | smallint, default 0 | |
| `reeks` | boolean[] | Per week: gehaald of niet (voor de vlammetjes) |
| `gewonnen_id` | uuid, nullable | Gewonnen beloning, tot een nieuwe gekozen wordt |
| `beste` | smallint, default 0 | Langste reeks |
| `laatste_week` | date | Maandag van de laatst afgesloten week |
| `bericht` | text, nullable | bv. "De streak is gebroken. Jullie beginnen opnieuw." |

Functie `streak_afsluiten(gezin uuid)`: sluit alle weken tussen `laatste_week` en de huidige week af volgens de regels in `docs/APP.md` (hoogstens 8 gemiste weken tegelijk). Wordt aangeroepen bij het openen van de app.

### `beloningen`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `emoji` | text | |
| `naam` | text | Standaard: Sushi-avond (5), Bowling (5), Film-avond (4), Maand Disney+ (6), Maand Netflix (6) |
| `weken` | smallint | Aantal goede weken nodig |
