# Tricky Gezinshelper – database

Eén Supabase-project ("tricky-gezinshelper", regio West EU, Ierland, eu-west-1), alleen voor deze app. Dit bestand beschrijft het doel van de database. De migraties in `supabase/migrations` zijn de waarheid: werk dit bestand bij na elke migratie.

## Hoe de data in elkaar zit

```
auth.users ──► gezinsleden ◄── gezinnen ──┬── weekmenu ──► gerechten (standaard of eigen)
 (login)      (naam, kleur)   (instellingen)├── gerecht_voorkeuren, gerecht_aanpassingen
                                           ├── winkellijst_items
                                           ├── taken, taak_sjablonen
                                           ├── activiteiten
                                           └── sporten, sport_logs, sport_planning, streaks, beloningen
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

RLS: lezen en wijzigen als `is_gezinslid(id)`. Rechtstreeks wijzigen kan alleen voor `naam`, `menu_aantallen` en `glutenvrij`; de code vernieuwt de beheerder met `gezin_code_vernieuwen`. Een nieuw gezin maak je via `gezin_maken`, niet met een gewone insert.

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

RLS: iedereen in het gezin leest de leden. De beheerder voegt leden toe, wijzigt en wist ze (niet zichzelf). Een lid wijzigt zijn eigen rij. Rechtstreeks aanpassen kan alleen voor `naam`, `kleur`, `rol`, `sport_doel` en `volgorde`; `user_id` en `gezin_id` veranderen alleen via de functies. Een trigger (`gezinsleden_rol_bewaken`) laat alleen de beheerder de rol veranderen en zorgt dat er altijd een beheerder met een account overblijft.

### Functies

Migratie: `supabase/migrations/20261215163031_gezinnen.sql` (stap 1.4).

- `is_gezinslid(g uuid)` en `is_beheerder(g uuid)` – security definer, voor de RLS-regels.
- `gezin_maken(naam text, leden jsonb) returns uuid` – security definer. Maakt het gezin, een uitnodigingscode, de gezinsleden, koppelt de aanroeper als beheerder, en zet de standaard taaksjablonen, sporten, streak en beloningen klaar (met de interne functies `gezin_standaarden` en `gezin_standaard_sport`). `leden` is een lijst zoals `[{"naam":"Patriek","kleur":0,"sport_doel":3,"ik":true},{"naam":"Lotte","kleur":1}]`; het lid met `"ik": true` is de aanroeper (zonder `ik` het eerste lid). Hoogstens 12 leden. Faalt als de gebruiker al in een gezin zit.
- `gezin_joinen(code text, gezinslid_id uuid default null) returns uuid` – security definer. Zoekt het gezin bij de code, koppelt `auth.uid()` aan het gekozen gezinslid zonder login (of maakt een nieuw lid). Faalt als de gebruiker al in een gezin zit. Een nieuw lid krijgt als naam `naam` uit de gebruikersgegevens of het deel van het e-mailadres voor de `@`; hij past dat daarna zelf aan. De code is niet hoofdlettergevoelig.
- `gezin_info(code text) returns jsonb` – security definer, voor de join-pagina (na het inloggen): `{"naam": "Gezin Bleys", "leden": [{"id": "…", "naam": "Lotte", "kleur": 1}]}` met alleen de leden zonder login, of `null` bij een onbekende code.
- `gezin_code_vernieuwen(gezin uuid) returns text` – security definer, alleen voor de beheerder: maakt een nieuwe uitnodigingscode (de oude link werkt dan niet meer).
- Uitnodigingscodes zijn 10 tekens uit `A–Z` en `2–9` zonder `I` en `O`, gemaakt met `gen_random_bytes`.
- Alle functies zijn alleen voor ingelogde gebruikers (`authenticated`), niet voor `anon`.

---

## Gerechten

Migratie: `supabase/migrations/20261219061500_gerechten.sql` (stap 2.1). De standaardgerechten staan in `supabase/seed.sql` (stap 2.2); die mag je opnieuw uitvoeren, eigen gerechten blijven dan zoals ze zijn.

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
| `bron` | text, nullable | bv. "Colruyt", of de site van een geïmporteerd recept ("15gram.be") |
| `created_at`, `updated_at` | timestamptz | `updated_at` via de trigger `zet_updated_at()` |

RLS: lezen als `gezin_id is null or is_gezinslid(gezin_id)`; toevoegen, wijzigen en wissen alleen als `gezin_id is not null and is_gezinslid(gezin_id)`.
`id` en `gezin_id` zijn na het toevoegen niet meer te wijzigen, en de foto van een eigen gerecht staat altijd onder `<gezin_id>/`.
Storage-bucket `gerechten` (migratie `20261219064500_gerechten_fotos.sql`, stap 2.5) is privé, alleen JPEG tot 2 MB; bestanden onder `<gezin_id>/`, alleen te lezen, toe te voegen en te wissen door leden van dat gezin (functie `is_eigen_gezinsmap(pad)`).

### `gerecht_voorkeuren`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `gezin_id` | uuid | |
| `gerecht_id` | text, FK → `gerechten.id` on delete cascade | |
| `favoriet` | boolean, default false | |
| `frequentie` | text, check in (`2w`, `m`, `s`), default `m` | Elke 2 weken, maandelijks, sporadisch (gewicht 6, 3, 1 in het algoritme) |
| `foto_path` | text, nullable | Eigen foto van dit gezin bij een standaardgerecht: pad in bucket `gerechten`, altijd onder `<gezin_id>/` (check). Leeg = de standaardfoto. Migratie `20261219120000_gerecht_foto_per_gezin.sql` (stap 6.2) |
| `verborgen` | boolean, default false | Verwijderd door dit gezin, ook voor standaardgerechten. Terug te zetten. Migratie `20261220210000_gerechten_verbergen.sql` (stap 6.12) |

PK `(gezin_id, gerecht_id)`. Geen rij betekent: geen favoriet, maandelijks, niet verborgen. RLS: alleen het eigen gezin, en alleen voor gerechten die dat gezin kan zien.

### `gerecht_aanpassingen`

Migratie: `supabase/migrations/20261220200000_gerecht_aanpassingen.sql` (stap 6.8). De eigen versie van een gezin van een **standaardgerecht**. Geen rij = het origineel. Eigen gerechten (`c_…`) worden rechtstreeks in `gerechten` aangepast.

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `gezin_id` | uuid | |
| `gerecht_id` | text, FK → `gerechten.id` on delete cascade | Alleen een standaardgerecht (RLS) |
| `naam`, `soort`, `emoji`, `bereidingstijd_min`, `glutenvrij`, `glutenvrij_alternatief`, `ingredienten`, `stappen`, `bron` | zoals in `gerechten` | Altijd de volledige versie, niet alleen wat verschilt |
| `created_at`, `updated_at` | timestamptz | |

PK `(gezin_id, gerecht_id)`. RLS: alleen het eigen gezin. De foto staat in `gerecht_voorkeuren.foto_path`. Samenvoegen gebeurt op één plaats: `src/lib/gerechten/server.ts`.

### `weekmenu`

Migratie: `supabase/migrations/20261219072000_weekmenu.sql` (stap 2.6).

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
| `created_at`, `updated_at` | timestamptz | |

Unique `(gezin_id, datum)`. Realtime aan. RLS: alleen het eigen gezin, en alleen gerechten die dat gezin kan zien.

Functies (security invoker, dus met de RLS van de gebruiker):

- `weekmenu_opslaan(gezin uuid, dagen jsonb, vervang boolean)` – bewaart een voorstel in één keer. `vervang = false` vult alleen ontbrekende dagen aan; `true` vervangt ook bestaande dagen, maar nooit een vastgezette dag.
- `weekmenu_verwisselen(gezin uuid, dag_a date, dag_b date)` – wisselt twee dagen, met punaise en winkellijst erbij.

### `winkellijst_items`

Migratie: `supabase/migrations/20261219080000_winkellijst.sql` (stap 3.1). De lijst zelf wordt berekend uit het weekmenu (`src/lib/winkellijst`). Deze tabel bewaart alleen de vinkjes en de eigen items.

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `datum` | date, nullable | De dag van het gerecht in het weekmenu; leeg voor eigen items |
| `sleutel` | text, nullable | `<gerecht_id>:<ingrediënt>` (kleine letters, zonder accenten); leeg voor eigen items |
| `tekst` | text | Het ingrediënt of eigen item |
| `in_huis` | boolean, default false | Afgevinkt |
| `gewist` | boolean, default false | Eigen item van de lijst gehaald. Zacht, want een echte delete meldt Realtime niet per gezin |
| `created_at`, `updated_at` | timestamptz | |

Unique `(gezin_id, datum, sleutel)`. Realtime aan. RLS: alleen het eigen gezin. Een vinkje hangt aan de dag en niet aan de kalenderweek, omdat het weekmenu elke dag opschuift: wat je zaterdag koopt, blijft maandag afgevinkt. De afdeling wordt altijd berekend.

Functie `winkellijst_vinken(gezin uuid, items jsonb, in_huis boolean)` (security invoker) zet ingrediënten in één keer op "in huis" of terug. `weekmenu_verwisselen` laat de vinkjes mee verhuizen met hun gerecht.

---

## Taken en agenda

Migratie: `supabase/migrations/20261219090000_planning.sql` (stap 4.1). RLS: alleen het eigen gezin. `wie` mag alleen leden van het eigen gezin bevatten (trigger `wie_bewaken`); een lid dat later gewist is, slaat de app over. `taken` en `activiteiten` staan in Realtime en worden zacht gewist (`gewist`), want een echte delete meldt Realtime niet per gezin.

### `taak_sjablonen`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `titel` | text | bv. "Hout naar binnen halen"; één keer per gezin (hoofdletters tellen niet) |
| `volgorde` | smallint | |

### `taken`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `titel` | text | |
| `dag` | smallint, 0–6 | Maandag = 0 |
| `week_start` | date, nullable | Maandag van de week; leeg bij een herhalende taak |
| `wie` | uuid[] | Gezinsleden |
| `herhalend` | boolean, default false | Elke week opnieuw open |
| `klaar_week` | date, nullable | Maandag van de week waarin de taak afgevinkt is; een herhalende taak is open als `klaar_week` vóór deze week ligt, een eenmalige als hij leeg is |
| `gewist` | boolean, default false | |
| `created_at` | timestamptz | |

### `activiteiten`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `titel` | text | |
| `datum` | date | |
| `van` | time, nullable | |
| `tot` | time, nullable | Alleen met `van`; vroeger dan `van` = de dag erna |
| `wie` | uuid[] | |
| `klaar` | boolean, default false | |
| `gewist` | boolean, default false | |
| `created_at` | timestamptz | |

---

## Sport

Migratie: `supabase/migrations/20261219100000_sport.sql` (stap 5.1). RLS: alleen het eigen gezin. `sport_logs` en `streaks` staan in Realtime.

### `sporten`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `naam` | text | Standaard: Crosstrainen, Rugoefeningen, Badminton, Dansen, Roeien, Wandelen, Fietsen, Boksen, Pingpong; één keer per gezin |
| `volgorde` | smallint | |
| `gewist` | boolean, default false | Zacht, zodat oude logs hun sport houden |

### `sport_logs`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `gezinslid_id` | uuid, FK → `gezinsleden.id` on delete cascade | |
| `datum` | date | |
| `sport_id` | uuid, nullable, FK → `sporten.id` on delete set null | |
| `gewist` | boolean, default false | Terug uitgevinkt (een echte delete meldt Realtime niet per gezin) |
| `created_at` | timestamptz | |

Unique `(gezinslid_id, datum, sport_id)`. Een trigger (`sport_log_bewaken`) controleert dat gezinslid en sport bij het gezin horen. De app vinkt af met `sport_loggen(gezin, gezinslid, sport, dag, gedaan)`.

### `sport_planning`

Migratie: `supabase/migrations/20261219130000_sport_planning.sql` (stap 6.5). Sport die vooraf gepland is. Of ze gedaan is, staat in `sport_logs` (zelfde gezinslid, sport en datum); deze tabel telt dus niet mee voor de streak. RLS: alleen het eigen gezin. Staat in Realtime.

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `gezinslid_id` | uuid, FK → `gezinsleden.id` on delete cascade | Ook een kind zonder account |
| `sport_id` | uuid, FK → `sporten.id` on delete cascade | |
| `datum` | date | |
| `gewist` | boolean, default false | Uit de planning gehaald |
| `created_at` | timestamptz | |

Unique `(gezinslid_id, datum, sport_id)`. Dezelfde trigger als bij `sport_logs` controleert het gezin. De app plant met `sport_plannen(gezin, gezinsleden uuid[], sport, dag, gepland)`, voor één of meer gezinsleden tegelijk.

### `streaks`

Eén rij per gezin. De app past alleen `max_gemist` rechtstreeks aan; de rest verandert in databasefuncties.

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `gezin_id` | uuid, PK | |
| `max_gemist` | smallint, 0–4, default 2 | Zoveel weken mag je missen; één meer en de streak breekt |
| `beloning_id` | uuid, nullable | De beloning waar jullie nu voor gaan |
| `goed` | smallint, default 0 | Weken waarin iedereen zijn doel haalde |
| `gemist` | smallint, default 0 | |
| `reeks` | boolean[] | Per week: gehaald of niet (voor de vlammetjes) |
| `gewonnen_id` | uuid, nullable | Gewonnen beloning, tot een nieuwe gekozen wordt |
| `beste` | smallint, default 0 | Langste reeks |
| `laatste_week` | date | Maandag van de laatst afgesloten week. Is met de lopende week een beloning gewonnen en een nieuwe gekozen, dan staat hier de lopende week |
| `startweek` | date, nullable | Begint een gezin midden in een week: de maandag van die week (= `laatste_week`). Ze telt alleen mee als ze gehaald is. Leeg zodra ze afgesloten is |
| `bericht` | text, nullable | bv. "De streak is gebroken. Jullie beginnen opnieuw." |

Migraties `supabase/migrations/20261219110000_streak.sql` (stap 5.3 en 5.4) en `20261220190000_streak_meteen.sql` (stap 6.7).

De rij bevat alleen afgesloten weken. De lopende week telt de app erbij zodra ze gehaald is (`streakMetWeek` in `src/lib/sport/streak.ts`); ze wordt pas bij het afsluiten bewaard.

Functie `beloning_kiezen(gezin uuid, beloning uuid)`: sluit eerst de voorbije weken af en begint dan opnieuw te tellen voor die beloning. Was de oude beloning gewonnen met de lopende week, dan telt die week niet ook voor de nieuwe. Het werk zit in de interne `beloning_kiezen_op(gezin, beloning, vandaag)`.

Functie `streak_afsluiten(gezin uuid)`: sluit alle weken tussen `laatste_week` en de huidige week af volgens de regels in `docs/APP.md` (hoogstens 8 gemiste weken tegelijk). Wordt aangeroepen bij het openen van Sport; doet niets als alles al afgesloten is. Het rekenwerk zit in de interne `streak_afsluiten_op(gezin, vandaag)` en `streak_week_gehaald(gezin, week)`.

### `beloningen`

| Kolom | Type | Uitleg |
| --- | --- | --- |
| `id` | uuid, PK | |
| `gezin_id` | uuid | |
| `emoji` | text | |
| `naam` | text | Standaard: Sushi-avond (5), Bowling (5), Film-avond (4), Maand Disney+ (6), Maand Netflix (6) |
| `weken` | smallint, 1–12 | Aantal goede weken nodig |
| `volgorde` | smallint | |

De beloning waar jullie voor gaan of die gewonnen is, kan je niet wissen.
