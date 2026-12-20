# Tricky Gezinshelper – plan van aanpak

Dec 15, 2026 · @Tricky

## Samenvatting

We zetten de werkende demo "Tricky Gezinshelper" (een artifact, alles in `localStorage` op één toestel) om naar een echte app met een database, zodat het hele gezin dezelfde gegevens ziet op zijn eigen gsm. Het weekmenu, de winkellijst, de taken, de agenda en de sport-streak worden gedeeld per gezin.

De Gezinshelper is een **aparte app**, los van de Tricky-apps Ghost Ride, Beastmode en Ticks: een eigen repo, een eigen Supabase-database en een eigen Vercel-project. Er is geen gedeelde data met de sport-apps, dus een aparte database houdt alles eenvoudig en veilig. We gebruiken wel dezelfde technieken en werkwijze als bij Beastmode, zodat je niets nieuws moet leren.

| Onderdeel | Wat de app doet |
| --- | --- |
| Vandaag | Startscherm: gerecht van vandaag, taken en agenda van vandaag, sportstatus |
| Weekmenu | 7 dagen, automatisch voorgesteld per soort (vis, vegetarisch, kip, vlees, vrijdag friet), vastzetten met een punaise, verslepen, wisselen, zelf kiezen |
| Gerechten | Receptenboek met zoeken op naam of ingrediënt, filters, favorieten, hoe vaak een gerecht mag terugkomen, glutenvrije aanpassing, eigen recepten toevoegen of importeren |
| Winkellijst | Ingrediënten van de gekozen gerechten, afvinken wat in huis is, per afdeling, delen via WhatsApp |
| Taken | Klusjes per gezinslid met een kleur, vaste sjablonen, herhalend per week |
| Agenda | Activiteiten per dag en per gezinslid, met een link naar Google Agenda |
| Sport | Weekdoel per gezinslid, sporten afvinken, vlam-streak met een beloning voor het hele gezin |

**Vaste keuzes:**

- **Code:** één Next.js-app (geen monorepo nodig, het is één app) in een nieuwe repo `tricky-gezinshelper`.
- **Database:** een nieuw Supabase-project `tricky-gezinshelper` in de EU (Ierland, eu-west-1). Gegevens van kinderen en een gezinsagenda zijn persoonsgegevens, dus EU.
- **Login:** e-mail met magic link, zoals bij Beastmode. Eén volwassene maakt het gezin aan en nodigt de anderen uit met een link (via WhatsApp). Kinderen zonder e-mail zijn gezinsleden zonder account.
- **Hosting:** Vercel, één project, gekoppeld aan de repo.
- **Werken met Claude:** plannen in een Claude-project "Tricky Gezinshelper", code schrijven met Claude Code in de repo. De context staat in de repo zelf (`CLAUDE.md` en `docs/`).

## Belangrijke keuze: account of geen account

De demo en het marketingplan beloven "gratis, geen account". Zodra het gezin samen dezelfde lijst wil zien, is een database nodig, en dus een vorm van login. Het voorstel:

- **Inloggen met een magic link** (geen wachtwoord). Eén keer per toestel.
- **Uitnodigen met een link**: de beheerder deelt een link in de WhatsApp-groep, de anderen tikken erop en zitten in het gezin.
- **Kinderen zonder account**: ze staan in de app met naam en kleur, maar loggen niet in.
- Marketing aanpassen naar: "Gratis, geen wachtwoord, geen reclame. Jullie gegevens zijn alleen voor jullie gezin."

**Beslist op 15/12/2026: magic link met uitnodigingslink.**

Alternatief (niet gekozen): de app blijft lokaal zonder account en deelt alleen via WhatsApp-berichten. Dan is er geen database nodig, maar ziet niet iedereen dezelfde lijst.

## Werken met Claude: project en context

Maak een **apart** Claude-project "Tricky Gezinshelper" (los van het project "Tricky" van de sport-apps), en zet de context die Claude Code nodig heeft in de repo. Claude Code leest alleen wat in de repo staat.

| Plek | Waarvoor | Wat zet je erin |
| --- | --- | --- |
| Claude-project "Tricky Gezinshelper" (claude.ai) | Plannen, ontwerpen, marketing, vragen | Dit plan, `DATABASE.md`, het marketingplan, de presentatie, de mockups, en de projectinstructie uit `docs/CLAUDE-PROJECT.md` |
| De repo `tricky-gezinshelper` (Claude Code) | Code schrijven, database bouwen, testen | `CLAUDE.md` + de map `docs/` + `design/` |

**De context in de repo:**

| Bestand | Inhoud | Lengte |
| --- | --- | --- |
| `CLAUDE.md` | Wat de app is, de mappen, de commando's, de regels | Kort, max. 1 à 2 schermen |
| `docs/PLAN.md` | Dit stappenplan met vinkjes; Claude vinkt af wat klaar is | Lang |
| `docs/DATABASE.md` | Alle tabellen, RLS per gezin, uitnodigen | Middel |
| `docs/APP.md` | Functies, schermen, het weekmenu-algoritme, de streak-regels, de WhatsApp-teksten, de huisstijl | Middel |
| `docs/CLAUDE-PROJECT.md` | Instructie om in het Claude-project te plakken en de startzin per sessie | Kort |
| `design/` | De HTML-demo en de mockups uit de artifacts | – |

**Zo start je elke werksessie in Claude Code:**

> Lees CLAUDE.md en docs/PLAN.md. Voer stap 1.4 uit. Vraag het als iets niet duidelijk is. Test het, vink de stap af in docs/PLAN.md en maak een commit.

## Architectuur

```
tricky-gezinshelper/
├── CLAUDE.md
├── AGENTS.md            (door Next.js gemaakt)
├── docs/                plan, database, app-specificatie, instructies
├── design/              HTML-demo en mockups uit de artifacts
├── public/gerechten/    foto's van de standaardgerechten
├── src/
│   ├── app/             pagina's (vandaag, menu, gerechten, winkellijst, taken, agenda, sport, instellingen)
│   ├── components/      knoppen, kaarten, tegels, avatars, onderbalk
│   └── lib/
│       ├── supabase/    client voor browser en server, types
│       ├── menu/        weekmenu-algoritme (met tests)
│       └── whatsapp/    teksten voor WhatsApp
└── supabase/
    ├── migrations/      alle database-wijzigingen
    └── seed.sql         de standaardgerechten met recepten
```

**Tabellen** (details in `docs/DATABASE.md`):

| Tabel | Inhoud |
| --- | --- |
| `gezinnen` | Naam van het gezin, uitnodigingscode, instellingen (aantal per soort, glutenvrij) |
| `gezinsleden` | Naam, kleur, rol (beheerder of lid), gekoppelde login (optioneel) en sportdoel |
| `gerechten` | Standaardgerechten (voor iedereen) en eigen gerechten (per gezin), met ingrediënten en stappen |
| `gerecht_voorkeuren` | Per gezin: favoriet en hoe vaak een gerecht mag terugkomen |
| `gerecht_aanpassingen` | Per gezin: de eigen versie van een standaardgerecht |
| `weekmenu` | Gerecht per dag, vastgezet of niet, op de winkellijst of niet |
| `winkellijst_items` | Wat al in huis is, en extra items die je zelf toevoegt |
| `taken`, `taak_sjablonen` | Klusjes per gezinslid, en de vaste lijst om snel te kiezen |
| `activiteiten` | Agenda: dag, uur, wie |
| `sporten`, `sport_logs`, `sport_planning` | De sportlijst van het gezin, wat iemand deed en wat gepland is |
| `streaks`, `beloningen` | De vlam-streak van het gezin en de beloningen om te winnen |

Elke tabel heeft `gezin_id` en Row Level Security: je ziet alleen de data van je eigen gezin.

## Fase 0: voorbereiding

Doel: alles staat klaar voordat er code geschreven wordt. Je hebt de accounts en programma's al van Beastmode, dus dit gaat snel.

- [x] **0.1** Een map `C:\dev\tricky-gezinshelper` maken, naast `tricky-beastmode`.
- [x] **0.2** Een lege, privé GitHub-repo `tricky-gezinshelper` maken: https://github.com/Tricky-pb/tricky-gezinshelper
- [ ] **0.3** In claude.ai een apart project "Tricky Gezinshelper" maken. Zet de instructie uit `docs/CLAUDE-PROJECT.md` in de projectinstructies, en dit plan, `DATABASE.md`, het marketingplan en de presentatie in de projectkennis.
- [x] **0.4** Beslissen over login: magic link met uitnodigingslink (beslist op 15/12/2026). Zie "Belangrijke keuze" hierboven.
- [x] **0.5** De artifacts als HTML in `design/` zetten (gedaan op 15/12/2026): "Tricky Gezinshelper" (de demo, als `gezinshelper.html`), "Donkere modus en naam" en "Logo-ideeën".
- [x] **0.6** Het logo kiezen (het hart in vier gezinskleuren uit de demo, of een ander idee uit "Logo-ideeën"). *Gekozen op 16/12/2026: het hart uit de demo.*

**Klaar als:** de map en de lege repo bestaan en de drie HTML-bestanden in `design/` staan.

## Fase 1: fundament

Doel: een lege maar werkende app met database, login en gezin, online op Vercel. Vanaf hier werk je met Claude Code, telkens een stap per sessie.

**Repo en app**

- [x] **1.1** Next.js 16-app met TypeScript, Tailwind v4, ESLint en pnpm in `C:\dev\tricky-gezinshelper`, dev-poort 3010. Vitest voor unit-tests. Pushen naar GitHub.
- [x] **1.2** `CLAUDE.md`, `README.md`, `docs/` en `design/` toevoegen (de bestanden uit dit plan).

**Database**

- [x] **1.3** Supabase-project "tricky-gezinshelper" maken in de EU (Ierland, eu-west-1), ref `jfoveaywpvxcyoanjlzp`. Lokaal `supabase init` en `supabase link` (de CLI maakt `supabase/config.jsonc`).
- [x] **1.4** Eerste migratie (`20261215163031_gezinnen.sql`): `gezinnen` en `gezinsleden`, de functie `is_gezinslid()`, RLS, en de functies `gezin_maken`, `gezin_joinen`, `gezin_info` en `gezin_code_vernieuwen` (zie `docs/DATABASE.md`). Getest met PGlite (geen Docker) en online gezet.
- [x] **1.5** `src/lib/supabase`: client voor browser, server en proxy, plus gegenereerde types. Script `pnpm gen-types`.

**Login en gezin**

- [x] **1.6** Supabase Auth met magic link. Redirect-URL's: `http://localhost:3010` en later het Vercel-adres. Instellingen in `supabase/config.jsonc`. *Gedaan op 16/12/2026: instellingen online, route `/auth/confirm` en de acties in `src/lib/supabase/auth.ts`. Echte login bevestigd op 19/12/2026. Nederlandse mails en de code in de mail kunnen pas met een eigen SMTP-dienst (zie 7.2).*
- [x] **1.7** Inlogpagina, en na de eerste login een korte onboarding: gezin maken (naam, gezinsleden met naam en kleur) of een uitnodigingslink openen. *Gebouwd op 16/12/2026: `/login`, `/welkom` en een voorlopige startpagina `/`. Bevestigd op 19/12/2026: gezin met vier leden gemaakt.*
- [ ] **1.8** Uitnodigen: knop "Nodig uit via WhatsApp" met een link `/join/<code>`. Wie de link opent en inlogt, kiest welk gezinslid hij is. *Gebouwd op 16/12/2026: kaart op `/`, pagina `/join/<code>`, WhatsApp-tekst met tests. Af te vinken na een test met twee toestellen.*

**Huisstijl**

- [x] **1.9** Thema uit de demo: licht (crème `#FFF4E4`, accent `#C9401A`) en donker (`#111722`, accent `#FF7A59`), Nunito Sans, het woordmerk "TRICKY / GEZINSHELPER" in Chakra Petch, de vier gezinskleuren, het hart-logo. Onderdelen Button, Card, Tile, Avatar, Sheet en de zwevende onderbalk. Voorbeeld op `/stijl`. *Klaar op 19/12/2026. De onderbalk staat voorlopig alleen op `/stijl`: hij komt in de app zodra zijn schermen bestaan (vanaf 2.7).*

**Online zetten**

- [x] **1.10** Vercel-project op de repo met de Supabase-sleutels als environment variables. Vercel-adres toevoegen bij de redirect-URL's. *Gedaan op 16/12/2026 (voor 1.8, om op de gsm te testen): GitHub gekoppeld (elke push naar `main` gaat online), project `tricky-gezinshelper` in team `tricky10`, `NEXT_PUBLIC_SUPABASE_URL` en `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` voor Production, Preview en Development, `vercel.json` met framework Next.js, online op https://tricky-gezinshelper.vercel.app (met `vercel deploy --prod`). Redirect-URL's in Supabase bijgewerkt.*

**Klaar als:** je op je gsm inlogt, een gezin maakt, een tweede persoon uitnodigt, en jullie allebei de gezinsnaam en de vier gezinsleden zien.

## Fase 2: gerechten en weekmenu

Doel: het weekmenu en het gerechtenboek werken zoals in de demo, maar gedeeld voor het hele gezin.

**Gerechten**

- [x] **2.1** Migratie voor `gerechten` en `gerecht_voorkeuren`. *Klaar op 19/12/2026.*
- [x] **2.2** `supabase/seed.sql` met alle 45 standaardgerechten uit de demo (`B`, `R`, `NI`, `TM`, `ALT` in `design/gezinshelper.html`): naam, soort, emoji, bereidingstijd, glutenvrij, glutenvrij alternatief, ingrediënten, stappen en bron (Colruyt). De foto's uit `IMG` als bestanden in `public/gerechten/<id>.jpg`. *Klaar op 19/12/2026. Zes gerechten hebben in de demo geen foto en tonen hun emoji.*
- [x] **2.3** Scherm Gerechten: tegels met foto, zoeken op naam of ingrediënt ("bevat: ..."), filter per soort, favorieten met een hartje, aantal resultaten. *Klaar op 19/12/2026.*
- [x] **2.4** Receptscherm: grote foto, chips (tijd, soort, glutenvrij), ingrediënten afvinken, genummerde stappen, glutenvrije aanpassing, "Hoe vaak mag dit terugkomen?" (elke 2 weken, maandelijks, sporadisch). *Klaar op 19/12/2026. Het afvinken van ingrediënten blijft niet bewaard: het dient om te koken.*
- [x] **2.5** Eigen gerecht toevoegen, aanpassen en verwijderen (naam, tijd, soort, ingrediënten en stappen per lijn, glutenvrij, alternatief), met een eigen foto in Supabase Storage. *Klaar op 19/12/2026.*

**Weekmenu**

- [x] **2.6** Migratie voor `weekmenu`. Het algoritme in `src/lib/menu` met tests (zie `docs/APP.md`): aantal per soort, vrijdag friet, geen twee keer dezelfde soort na elkaar, kans volgens de frequentie, vastgezette dagen blijven, glutenvrij-filter. *Klaar op 19/12/2026.*
- [x] **2.7** Scherm Weekmenu: 7 tegels vanaf vandaag, de tegel van vandaag groot, punaise om vast te zetten, verslepen om dagen te wisselen (ook met het toetsenbord), per dag Wissel, Kies en Recept. *Klaar op 19/12/2026. De onderbalk staat nu in de app, met alleen de schermen die al bestaan (Vandaag en Menu).*
- [x] **2.8** Knop "Nieuw voorstel" ("5 nieuwe, 2 blijven staan") en instellingen: aantal per soort met plus en min, voorkeuzes (Standaard, Meer vis, Meer vegetarisch, Meer kip), glutenvrij aan of uit. *Klaar op 19/12/2026.*
- [x] **2.9** Weekmenu delen via WhatsApp in het vaste formaat. *Klaar op 19/12/2026.*
- [x] **2.10** Realtime: past iemand het menu aan, dan zien de anderen het meteen (Supabase Realtime). *Klaar op 19/12/2026.*

**Klaar als:** twee gsm's hetzelfde weekmenu tonen, een vastgezet gerecht blijft staan bij een nieuw voorstel, en het menu klopt met de regels in `docs/APP.md`.

## Fase 3: winkellijst

Doel: in de winkel vink je samen af, en wat thuis al in de kast staat komt er niet op.

- [x] **3.1** Migratie voor `winkellijst_items`. *Klaar op 19/12/2026. Vinkjes hangen aan de dag van het gerecht, niet aan de kalenderweek.*
- [x] **3.2** Winkellijst uit de gerechten van het weekmenu die "op winkellijst" staan, gegroepeerd per afdeling (groenten en fruit, vlees en vis, zuivel en eieren, droog en overig). *Klaar op 19/12/2026.*
- [x] **3.3** Afvinken wat in huis is, extra items zelf toevoegen, lijst leegmaken voor een nieuwe week. *Klaar op 19/12/2026.*
- [x] **3.4** Delen via WhatsApp (alleen wat nog niet in huis is), in het vaste formaat. *Klaar op 19/12/2026.*
- [x] **3.5** Realtime: wat de ene afvinkt, verdwijnt bij de andere. *Klaar op 19/12/2026.*

**Klaar als:** twee mensen tegelijk in de winkel de lijst afvinken en de lijst op beide gsm's klopt.

## Fase 4: taken en agenda

Doel: iedereen ziet wie wat doet en wat er gepland is, met een kleur per gezinslid.

- [x] **4.1** Migratie voor `taken`, `taak_sjablonen` en `activiteiten`. *Klaar op 19/12/2026. Ook de standaardsjablonen in gezin_maken en voor bestaande gezinnen.*
- [x] **4.2** Taken: titel, dag, wie (een of meer gezinsleden), afvinken, filter per persoon, herhalend (staat elke maandag opnieuw open). Sjablonen zoals "Hout naar binnen halen", "Vuilnis buiten zetten". *Klaar op 19/12/2026.*
- [x] **4.3** Agenda: weekbalk met stippen (open of klaar), per dag de activiteiten met uur en wie, toevoegen met de zwevende plusknop. *Klaar op 19/12/2026.*
- [x] **4.4** Link "Zet in Google Agenda" per activiteit, en de agenda en taken delen via WhatsApp. *Klaar op 19/12/2026.*

**Klaar als:** een week lang taken en activiteiten voor alle vier de gezinsleden kloppen op elke gsm.

## Fase 5: sport en streak

Doel: het gezin motiveert elkaar met weekdoelen, een vlam-streak en een beloning.

- [x] **5.1** Migratie voor `sporten`, `sport_logs`, `streaks` en `beloningen`. *Klaar op 19/12/2026. Ook in gezin_maken en voor bestaande gezinnen.*
- [x] **5.2** Sportscherm: ringen per gezinslid (gedaan tegenover weekdoel), sport afvinken per dag, sportlijst van het gezin aanpassen. *Klaar op 19/12/2026.*
- [x] **5.3** De streak-regels uit `docs/APP.md` als databasefunctie die elke maandag de vorige week afsluit (ook als de app een paar weken niet geopend werd). *Klaar op 19/12/2026.*
- [x] **5.4** Beloningen kiezen (sushi-avond, bowling, film-avond, maand Disney+ of Netflix) met het aantal weken dat nodig is, en het winscherm. *Klaar op 19/12/2026.*

**Klaar als:** een week waarin iedereen zijn doel haalt een vlam geeft, en een week met een gemist doel als gemist telt.

## Fase 6: vandaag-scherm en extra's

- [x] **6.1** Startscherm Vandaag: het gerecht van vandaag met de knop Recept, taken en agenda van vandaag, sportstatus. *Klaar op 19/12/2026.*
- [x] **6.2** Recept importeren van een link, zonder AI en zonder sleutel (keuze van Tricky op 19/12/2026, in plaats van een import met de Claude API): de app leest het recept uit de pagina van een receptensite en vult het formulier van stap 2.5 in; jij kiest de soort, controleert en bewaart. En bij elk gerecht, ook een standaardgerecht, een knop "Foto vervangen". *Klaar op 19/12/2026. Colruyt, Albert Heijn en Libelle Lekker laten het ophalen niet toe; Dagelijkse Kost, 15gram, njam! en Leuke Recepten werken.*
- [x] **6.3** De app installeerbaar maken op gsm (PWA: icoon op het startscherm, werkt kort offline). *Icoon en manifest staan er al sinds 16/12/2026 (`src/app/manifest.ts`, `src/app/apple-icon.png`, `public/icons/`); offline werken nog niet.* *Klaar op 19/12/2026. Zonder internet opent de app met een eigen scherm en gaat ze vanzelf verder; de service worker bewaart geen gezinsgegevens.*
- [x] **6.4** Bestaande demodata overnemen: de gegevens uit de `localStorage` van de demo kopiëren via de console van de browser, en een import in `/instellingen/overnemen`. (Een knop in de demo zelf kan niet: dat is een artifact.) *Klaar op 19/12/2026. De uitleg staat in docs/APP.md en op het scherm zelf.*
- [x] **6.5** Sport vooraf plannen, op vraag van Tricky (19/12/2026), zoals in de demo: per dag van deze en volgende week, voor één of meer gezinsleden, ook kinderen zonder account. Geplande sport van vandaag staat op Vandaag en in het WhatsApp-bericht; afvinken telt mee voor de ring en de streak. *Klaar op 19/12/2026.*
- [x] **6.6** Alles in de weekplanning, op vraag van Tricky (19/12/2026): per dag ook de sport en het gerecht, met afvinken, en hetzelfde in het WhatsApp-bericht van de week. *Klaar op 19/12/2026.*
- [x] **6.7** Een gehaalde week telt meteen mee in de streak, op vraag van Tricky (20/12/2026): zodra iedereen zijn weekdoel haalt, ook midden in de week. Te zien op Sport, Vandaag en in het WhatsApp-bericht. *Klaar op 19/12/2026.*
- [x] **6.8** Elk gerecht aanpassen, op vraag van Tricky (20/12/2026): ook de standaardgerechten, met een eigen versie per gezin en "Terug naar origineel". *Klaar op 19/12/2026.*
- [x] **6.9** Sportringen op Sport en Vandaag: ouders bovenaan, kinderen eronder, op vraag van Tricky (20/12/2026). *Klaar op 19/12/2026.*
- [x] **6.10** Symmetrie op vraag van Tricky (20/12/2026): gezinsleden altijd gelijk verdeeld over de rijen (4 = 2 + 2), en een open app laadt een nieuwe versie vanzelf. *Klaar op 19/12/2026.*
- [x] **6.11** Sportringen met vier naast elkaar, op vraag van Tricky (20/12/2026). *Klaar op 19/12/2026.*
- [x] **6.12** Elk gerecht verwijderen voor het eigen gezin, op vraag van Tricky (20/12/2026), en terugzetten bij "Verwijderde gerechten". *Klaar op 19/12/2026.*

## Fase 7: testers en lancering

Doel: een paar bevriende gezinnen gebruiken de app en geven feedback. Volgt de promotieronde uit het marketingplan.

- [ ] **7.1** Privacyverklaring volgens de GDPR (gegevens van kinderen, gezinsagenda), en een knop om je gezin en al je data te wissen.
- [ ] **7.2** Supabase-back-ups controleren en een foutmelder instellen. Een eigen SMTP-dienst (bv. Resend) instellen en het blok `template` in `supabase/config.jsonc` aanzetten: Nederlandse mails, meer mails per uur, en een link die in elke browser werkt.
- [ ] **7.3** Marketingteksten aanpassen aan de login ("geen wachtwoord" in plaats van "geen account").
- [ ] **7.4** Drie bevriende gezinnen uitnodigen met het kant-en-klare bericht uit het marketingplan; feedback via een kort formulier.
- [ ] **7.5** Eigen domein (bijvoorbeeld `gezin.tricky.be`) koppelen in Vercel en Supabase Auth.

**Klaar als:** tien gezinnen de app geopend hebben en drie hem een hele week gebruiken (de succesmaat uit het marketingplan).

## Werkritme, regels en risico's

**Werkritme per stap:**

1. Maak in Claude Code een nieuwe branch, bijvoorbeeld `stap-2.6-weekmenu-algoritme`.
2. Laat Claude de stap uitvoeren met de startzin uit "Werken met Claude".
3. Bekijk de preview-link die Vercel voor die branch maakt en test het op je gsm.
4. Klopt het, merge dan naar `main`. Vercel zet het automatisch online.
5. Claude vinkt de stap af in `docs/PLAN.md`.

**Risico's:**

| Risico | Gevolg | Wat je doet |
| --- | --- | --- |
| Login voelt als drempel voor gezinnen | Minder mensen proberen de app | Magic link zonder wachtwoord, uitnodigen met één link, kinderen zonder account |
| Gegevens van kinderen (GDPR) | Boetes en verlies van vertrouwen | EU-regio, RLS per gezin, alleen naam en kleur van kinderen, gezin wissen mogelijk |
| Gratis Supabase-plan pauzeert na een week zonder gebruik | De app werkt tijdelijk niet | Dagelijks gebruik houdt hem wakker; Pro bij de lancering |
| Gratis Vercel-plan is alleen voor niet-commercieel gebruik | Niet toegelaten zodra je geld vraagt | Vercel Pro bij een betaalde versie |
| Recepten van Colruyt overnemen | Auteursrecht | Bron vermelden zoals nu; bij een publieke lancering alleen eigen of vrije recepten |
| Twee mensen passen tegelijk iets aan | De ene overschrijft de andere | Realtime en kleine wijzigingen per rij (niet het hele menu in één keer bewaren) |
| Te veel tegelijk bouwen | Niets raakt af | De fases strikt volgen; een fase is pas klaar als zijn "klaar als" klopt |
