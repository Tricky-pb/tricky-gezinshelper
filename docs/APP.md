# Tricky Gezinshelper – specificatie

Weekmenu, gerechtenboek, winkellijst, taken, agenda en sport voor het hele gezin.
Bron: de werkende demo `design/gezinshelper.html` (artifact "Tricky Gezinshelper", 8/12/2026). Waar dit bestand iets niet zegt, volg de demo.
Marketing en toon: het marketingplan "Tricky Gezinshelper marketingplan" in het Claude-project. Hoofdslogan: "Eten, plannen, samen. Zonder gedoe."

## Schermen

Zwevende onderbalk met vijf knoppen: **Vandaag**, **Menu**, **Taken**, **Agenda**, **Sport**. De actieve knop is breder en toont zijn naam. Gerechten, Winkellijst en Instellingen open je vanuit Menu en de kop.

| Scherm | Route | Inhoud |
| --- | --- | --- |
| Vandaag | `/vandaag` | Startscherm. Woordmerk en knop Instellingen, groet en datum, groot kaartje met het gerecht van vandaag (foto rechts, knop Recept), agenda, geplande sport en taken van vandaag om af te vinken (met een link naar taken die van eerder open staan), WhatsApp-knop, sportringen met de stand van de streak, en wat we morgen eten. Ververst live |
| Weekmenu | `/menu` | 7 tegels in twee kolommen vanaf vandaag; vandaag groot met badge "Vandaag" en bereidingstijd. Onderaan: Winkellijst (aantal gerechten) en Nieuw voorstel; daaronder "Alle gerechten" |
| Recept | `/gerechten/[id]` | Foto in een cirkel, chips, ingrediënten afvinken (doorstrepen), genummerde stappen, glutenvrije aanpassing, frequentie, favoriet, knop Foto vervangen |
| Gerechten | `/gerechten` | Zoekveld, chips per soort en "♥ Favorieten (n)", tegels met foto, tijd, glutenvrij of glutenvrij*; knoppen + Nieuw en Importeer van link |
| Demo overnemen | `/instellingen/overnemen` | Gegevens uit de oude demo plakken of als bestand kiezen, bekijken en overnemen |
| Importeren | `/gerechten/importeren` | Link plakken, recept ophalen, nakijken in het gewone formulier en bewaren |
| Winkellijst | `/winkellijst` | Items per afdeling, afvinken, eigen item toevoegen, WhatsApp-knop |
| Taken | `/taken` | Filter per gezinslid (avatars), taken per dag, afvinken, sjablonen, plusknop |
| Agenda | `/agenda` | Weekbalk met 7 dagen en stippen (oranje = open, groen = klaar), per dag activiteiten, taken, sport en het gerecht, link naar Google Agenda |
| Sport | `/sport` | Ring per gezinslid (gedaan/doel), sporten afvinken en vooraf plannen, vlammetjes van de streak, beloning en voortgang |
| Instellingen | `/instellingen` | Gezin en leden, uitnodigen (WhatsApp-knop, de link en Kopieer; voor de beheerder "Nieuwe link maken"), menu-aantallen en voorkeuzes, glutenvrij, thema (licht, donker, systeem), uitloggen. Weekdoelen voor sport stel je in op Sport. Namen en kleuren aanpassen kan nog niet |
| Inloggen | `/login` | Woordmerk, e-mailadres, knop "Stuur mij een inloglink", daarna "Check je mail". Met `?fout=link` een melding dat de link niet werkt; met `?next=` ga je na het inloggen terug |
| Uitnodiging | `/join/<code>` | Eerst inloggen (de proxy stuurt naar `/login?next=/join/<code>`, met de melding "Log in om bij je gezin te komen"). Dan "Kom erbij in <gezin>": kies een gezinslid zonder account of "Ik sta er niet bij", knop "Kom erbij" (roept `gezin_joinen` aan). Zit je al in een gezin, of werkt de code niet, dan een melding |
| Welkom | `/welkom` | Na de eerste login zonder gezin: naam van het gezin, gezinsleden met naam, kleur (4 bolletjes) en "Dit ben ik", knop "Gezin maken" (roept `gezin_maken` aan) |
| Start | `/` | Gaat door naar `/vandaag`. Zonder login naar `/login`, zonder gezin naar `/welkom` |

## Inloggen (magic link)

Geen wachtwoord. Je typt je e-mailadres en krijgt een mail met een link.

- **Nu (gratis plan, mailserver van Supabase):** de standaardmail van Supabase (Engels). De link gaat via Supabase naar `/auth/confirm?next=…&code=…`; de route logt je in met `exchangeCodeForSession` en stuurt je naar `next` (bv. `/join/<code>`). Dit werkt alleen in de browser waar je de mail vroeg: open de mail dus op hetzelfde toestel en in dezelfde browser.
- **Later (eigen SMTP-dienst, bv. Resend):** Supabase gebruikt dan onze Nederlandse mails uit `supabase/templates` (knop plus een code van 8 cijfers). De knop gaat naar `/auth/confirm?next=…&token_hash=…&type=email` en werkt in elke browser of app. De code typ je in de app zelf (server-actie `verifyCode` in `src/lib/supabase/auth.ts`). Eigen sjablonen zonder eigen SMTP weigert Supabase op het gratis plan.
- Een mislukte link stuurt naar `/login?fout=link`.
- `next` is altijd een pad binnen de app (`veiligNext`), nooit een ander domein.
- Wie niet ingelogd is, stuurt de proxy (`src/proxy.ts`) naar `/login?next=<pad>`.
- Hoogstens één mail per minuut per adres. Met de ingebouwde mailserver van Supabase kunnen er maar een paar mails per uur; voor de lancering (fase 7) komt er een eigen SMTP-dienst.
- Mailteksten (klaar voor eigen SMTP, nog niet actief): `supabase/templates/magic_link.html` (bestaand account) en `confirmation.html` (eerste keer). Onderwerpen: "Je inloglink voor de Gezinshelper" en "Welkom bij de Gezinshelper". Het blok `template` in `config.jsonc` staat in commentaar tot `smtp` ingesteld is.
- Instellingen in `supabase/config.jsonc` (`auth`): `site_url` `https://tricky-gezinshelper.vercel.app`, redirect-URL's `http://localhost:3010/**`, `http://127.0.0.1:3010/**`, `https://tricky-gezinshelper.vercel.app/**` en de previews `https://tricky-gezinshelper-*-tricky10.vercel.app/**`. Online gezet op 16/12/2026 met `supabase config push`.

## Gerechten

- Soorten: `vis` (Vis 🐟), `veg` (Vegetarisch 🥗), `kip` (Kip 🍗), `vlees` (Vlees 🥩), `friet` (Vrijdag 🍟).
- 45 standaardgerechten uit de demo (`supabase/seed.sql`), 25 met een recept van Colruyt en 39 met een foto (de andere tonen hun emoji). Ingrediënten en stappen staan in de demo in één lijst `R[id]` gescheiden door `|`; de eerste `NI[id]` elementen zijn ingrediënten, de rest stappen. Bereidingstijd in `TM`, glutenvrije alternatieven in `ALT`.
- Glutenvrij: een gerecht is `glutenvrij` of heeft een `glutenvrij_alternatief` ("glutenvrij te maken", in tegels `glutenvrij*`). Staat glutenvrij aan voor het gezin, dan komen alleen die gerechten in aanmerking en toont het menu de aanpassing.
- Zoeken: op naam of op ingrediënt; bij een treffer op ingrediënt toont de tegel "bevat: <ingrediënt>". Accenten en hoofdletters tellen niet mee. Filters: favorieten en soort, samen te gebruiken. Het hartje geldt voor het hele gezin. Code: `src/lib/gerechten` (`filterGerechten`, met tests) en `src/components/GerechtenFilter.tsx`.
- Receptscherm (`/gerechten/<id>`): foto, hartje, tijd, soort en glutenvrij, de glutenvrije aanpassing, ingrediënten om af te vinken (niet bewaard), genummerde stappen, bron en de frequentie.
- Eigen gerecht: `/gerechten/nieuw` en `/gerechten/<id>/aanpassen`. Ingrediënten en stappen één per lijn; streepjes en nummers vooraan vallen weg. De foto wordt in de browser verkleind tot 1000 px (JPEG, zonder locatiegegevens) en staat in de privé-bucket `gerechten`; de app toont hem met een link die een uur werkt. Een eigen gerecht, ook een geïmporteerd, kan je volledig aanpassen.
- Gerecht verwijderen: de knop staat op het receptscherm en onderaan het aanpasscherm, bij elk gerecht, met bevestiging. Het gerecht wordt verborgen voor het eigen gezin (`gerecht_voorkeuren.verborgen`): niet meer in het gerechtenboek, het zoeken, het kiezen en nieuwe weekmenu's. Een dag die er al mee op het menu staat, blijft zoals hij is. Onderaan Gerechten staat dan "Verwijderde gerechten" (`/gerechten/verwijderd`) om het terug te zetten; een eigen gerecht kan je daar met ✕ voorgoed wissen.
- Standaardgerecht aanpassen: met dezelfde knop "Gerecht aanpassen". Naam, soort, tijd, glutenvrij, ingrediënten, stappen, bron en foto kunnen veranderen. De wijziging geldt alleen voor het eigen gezin (tabel `gerecht_aanpassingen`); andere gezinnen zien het origineel. Het gerecht houdt zijn id, dus menu, winkellijst, hartje en frequentie blijven kloppen, en de versie van het gezin staat overal, ook bij het zoeken en in WhatsApp. "Terug naar origineel" onderaan het formulier wist de eigen versie; een eigen foto blijft staan.
- Foto vervangen kan bij elk gerecht op het receptscherm. Bij een eigen gerecht verandert de foto van dat gerecht. Standaardgerechten zijn gedeeld met andere gezinnen: daar komt de foto in `gerecht_voorkeuren.foto_path` en ziet alleen het eigen gezin hem. Overal waar een gerecht staat, gaat de foto van het gezin voor. Het oude eigen bestand wordt gewist.

### Gegevens uit de demo overnemen

`/instellingen/overnemen`, met het algoritme in `src/lib/demo/demo.ts`. Zo haalt Tricky de gegevens uit de demo, op de computer en in de browser waarin de demo gebruikt werd:

1. Open de demo, klik met de rechtermuisknop midden in de demo en kies Inspecteren.
2. Open het tabblad Console. Kies in de keuzelijst linksboven ("top") het venster van de demo.
3. Plak `copy(localStorage.getItem('weekmenu'))` en druk op Enter.
4. Plak de tekst in de app, of bewaar hem als bestand en kies dat bestand.

Komt er niets of `null`, dan heeft de demo in die browser niets bewaard.

- De app toont eerst wat erbij komt; pas na "Neem dit over" wordt er iets bewaard. Er wordt niets gewijzigd of gewist, en een tweede keer overnemen voegt niets dubbel toe. Ook wat in de app gewist is, komt niet terug.
- Komt mee: eigen gerechten met hun foto, hartjes en frequenties (alleen wat afwijkt van de beginwaarde van de demo, en alleen waar het gezin in de app nog niets koos), open en herhalende taken, afspraken, vaste taaknamen, sporten en beloningen die nog niet bestaan.
- Taken en afspraken komen op de eerstvolgende keer dat het die weekdag is; een taak zonder dag komt op vandaag. Een afspraak stond in de demo op een weekdag zonder datum en komt dus één keer in de agenda.
- Namen worden gekoppeld aan gezinsleden met dezelfde naam. Wie niet gevonden wordt, staat in het overzicht.
- Komt niet mee: het weekmenu, instellingen, weekdoelen, geplande sport, de streak en afgewerkte eenmalige taken.

### Zonder internet

- De app openen zonder verbinding toont `public/offline.html` ("Geen internet", knop Probeer opnieuw) via de service worker `public/sw.js`. Zodra er verbinding is, laadt de app vanzelf. De service worker bewaart bewust geen pagina's of gegevens van het gezin, want die zouden ongemerkt verouderen. Verhoog de versie in `sw.js` als `offline.html` verandert.
- Valt de verbinding weg terwijl de app open is, dan blijft het scherm staan met bovenaan een melding dat het verouderd kan zijn (`src/components/Verbinding.tsx`). Afvinken en toevoegen wachten en gaan vanzelf door zodra er weer verbinding is, zolang de app open blijft (`experimental.useOffline` van Next.js). Een foto bewaren kan niet zonder internet.
- Nieuwe versie: een open app vergelijkt bij het openen, terugkomen of wisselen van scherm (hoogstens één keer per minuut) haar versie met `/versie` en herlaadt als er een nieuwe online staat. Niet terwijl iemand iets invult. Code: `src/components/NieuweVersie.tsx`.
- De service worker werkt alleen in de productieversie, niet met `pnpm dev`.

### Importeren van een link

- Geen AI en geen sleutel: receptensites zetten hun recept als schema.org `Recipe` in de pagina (JSON-LD, ook in `@graph`, of microdata). `leesRecept` in `src/lib/gerechten/recept.ts` haalt er naam, tijd (`totalTime`, anders voorbereiding + kooktijd), ingrediënten, stappen en foto uit. De bron is de naam van de site.
- Soort en glutenvrij staan niet (betrouwbaar) in de pagina: die kiest de gebruiker. Niets wordt bewaard voor iemand op Opslaan tikt.
- De foto wordt opgehaald en in de browser verkleind, en komt bij het opslaan in de eigen bucket; er wordt nooit naar de andere site gelinkt. Vervangen of weglaten kan meteen of later.
- De server haalt alleen openbare adressen op (`src/lib/gerechten/ophalen.ts` en `link.ts`): http of https op de gewone poort, geen interne IP-adressen (nagekeken op het adres waarmee echt verbonden wordt, ook na doorsturen), hoogstens 10 seconden, 5 MB per pagina en 3,5 MB per foto.
- Getest op 19/12/2026 met echte recepten: Dagelijkse Kost, 15gram, njam! en Leuke Recepten werken. Colruyt en Albert Heijn weigeren programma's, en Libelle Lekker geeft geen recept terug; dat omzeilen we niet. De app zegt het dan, en het recept kan met + Nieuw.
- Frequentie per gerecht: `2w` Elke 2 weken (gewicht 6), `m` Maandelijks (gewicht 3, standaard), `s` Sporadisch (gewicht 1).

## Weekmenu-algoritme (`src/lib/menu`)

Overgenomen uit `gen()` en `pick()` in de demo. Dag 0 = maandag, dag 4 = vrijdag.

1. **Vastgezette dagen blijven.** Elke dag met `vast = true` en een gerecht houdt dat gerecht. Hun gerechten tellen als "gebruikt", en hun soort telt af van het aantal per soort (behalve friet).
2. **Soorten verdelen.** Uit `menu_aantallen` (standaard vis 2, veg 2, kip 1, vlees 1) maak je een lijst soorten voor de vrije dagen ma, di, wo, do, za, zo. Te veel soorten: willekeurig inkorten. Te weinig: aanvullen met een willekeurige soort uit de oorspronkelijke lijst (of `veg`).
3. **Niet twee keer dezelfde soort na elkaar.** Schud de lijst tot 60 keer tot er in de hele week geen twee dezelfde soorten naast elkaar staan, ook niet naast een dag die blijft staan; lukt het niet, neem de schudding met de minste herhalingen.
4. **Gerecht kiezen per soort.** Kandidaten: gerechten van die soort, nog niet gebruikt deze week, en bij glutenvrij alleen `glutenvrij` of met alternatief. Kies gewogen naar frequentie (6, 3, 1). Geen kandidaat: de dag blijft leeg ("Geen gerecht").
5. **Vrijdag is frietdag.** Is vrijdag niet vastgezet, kies dan een `friet`-gerecht (gewogen).
6. Bij elk gekozen gerecht: `glutenvrij_aangepast = glutenvrij aan en gerecht niet glutenvrij en wel een alternatief`.
7. Het menu loopt altijd van vandaag tot en met zes dagen later (Belgische tijd). Bij het openen vult de app alleen de dagen aan die nog geen rij hebben, met dezelfde regels; wat er al staat, blijft en telt mee. Was de app langer dan een week niet open, dan is dat dus een volledig nieuw voorstel.

Voorkeuzes voor de aantallen: Standaard (vis 2, veg 2, kip 1, vlees 1), Meer vis (3, 1, 1, 1), Meer vegetarisch (1, 3, 1, 1), Meer kip (1, 2, 2, 1).

Handelingen per dag: **Wissel** (ander gerecht van dezelfde soort), **Kies** (zelf een gerecht kiezen uit de lijst), **Recept**, **punaise** (vast of los), **verslepen** (twee dagen wisselen; met het toetsenbord via de pijltjes), **op winkellijst** aan of uit.
Een tik op de tegel opent het paneel met Wissel, Kies zelf, winkellijst en recept; punaise en greep staan op de tegel zelf. Wissel neemt nooit een gerecht dat al op het menu staat. Kies je een gerecht van een andere soort, dan volgt de kleur van de dag. Staat glutenvrij aan en past een gerecht niet, dan staat er "niet glutenvrij" op de tegel.
De knop Nieuw voorstel toont "vervangt alle 7" of "5 nieuwe, 2 blijven staan".
Instellen (`/instellingen`): aantal dagen per soort met plus en min (0 tot 6), de voorkeuzes en glutenvrij. Dat geldt voor het hele gezin, vanaf het volgende voorstel; het menu van nu blijft staan. Samen meer of minder dan 6 dagen mag: de app zegt wat er dan gebeurt. Gezin, leden, uitnodigen en thema staan voorlopig nog op `/`.

Live: past iemand het menu aan, dan ververst het scherm bij de anderen vanzelf (`src/components/Live.tsx`, Supabase Realtime op `weekmenu`). Ook als je de app terug opent of de verbinding terugkomt.

Tests: vastgezette dagen blijven, vrijdag is friet, geen twee dezelfde soorten na elkaar als het kan, geen gerecht twee keer in een week, glutenvrij-filter, gewichten (statistisch over 1000 trekkingen).

## Winkellijst

- Scherm `/winkellijst`, te openen vanaf het weekmenu en de startpagina. Code: `src/lib/winkellijst` (`bouwLijst`, `afdelingVan`, met tests).
- Ingrediënten van alle gerechten in het menu (zeven dagen vanaf vandaag) met `op_winkellijst = true`, plus eigen items. Kraanwater ("3 dl water") komt er niet op. Is de glutenvrije aanpassing nodig, dan staat die erbij onder Droog, sauzen en overig.
- Dezelfde tekst in meerdere gerechten is één lijn: "2 uien (2×)". Onder elk item staat voor welke gerechten het is.
- Afdeling bepalen met trefwoorden (uit `WAG` in de demo, hoofdletterongevoelig):
  - 🥦 **Groenten en fruit**: witloof, champignon, mango, bessen, sjalot, prei, ui, tomaat, paprika, wortel, courgette, aubergine, sla, salade, spinazie, broccoli, bloemkool, asperge, komkommer, aardappel, look, citroen, appel, peterselie, bieslook, basilicum, munt, selder, pompoen, mais, erwt, boon, avocado, banaan, fruit, gember, spruit, koolrabi, rucola, lente-ui
  - 🥩 **Vlees en vis**: kip, gehakt, vlees, worst, spek, ham, zalm, kabeljauw, vis, garnaal, tonijn, balletjes, steak, filet, burger, bacon, scampi
  - 🥛 **Zuivel en eieren**: melk, room, boter, kaas, yoghurt, ei, eieren, eitjes, mozzarella, parmezaan, feta, mascarpone, crème, slagroom
  - 🥫 **Droog, sauzen en overig**: al de rest
- Verfijningen op de demo, omdat ze anders in de verkeerde afdeling vielen: bouillon, kokosmelk, azijn, pepersaus, preiselsaus, paprikapoeder, kikkererwten, cappelletti en tomaten in blik horen bij overig; garnalensalade bij vlees en vis; kropsla, slamix, krieltjes en paddenstoelen bij groenten; beenham, hoevekip, forel, rog en bitterballen bij vlees en vis.
- Aantikken = in huis: het item gaat naar het inklapbare deel "In huis" onderaan, en daar kan je het terugzetten. Eigen items (hoogstens 120 tekens) voeg je bovenaan toe en wis je met het kruisje.
- "Lijst leegmaken" (na bevestiging): alle ingrediënten gaan naar "In huis" en de eigen items verdwijnen, voor het hele gezin. Nieuwe dagen in het menu komen er vanzelf weer bij.
- Live: wat de ene aantikt, verdwijnt bij de andere (`Live.tsx` op `winkellijst_items` en `weekmenu`).
- De eerste afdeling die past wint. Afgevinkt = in huis, en gaat niet mee in het WhatsApp-bericht.

## WhatsApp-teksten

Elk bericht begint met dezelfde kop en scheidingslijn:

```
❤️ *TRICKY GEZINSHELPER* ❤️
_<titel> · <datums>_
━━━━━━━━━━━━━━━━
```

Lijnen in een lijst beginnen met `> `. Datums in het Nederlands (België), bv. "15 – 21 december".

Winkellijst:

```
❤️ *TRICKY GEZINSHELPER* ❤️
_🛒 Winkellijst · 15 – 21 december_
━━━━━━━━━━━━━━━━

🥦 *Groenten en fruit*
> 2 stronken prei
> 4 tomaten

🥩 *Vlees en vis*
> 4 zalmfilets

💜 _Fijne boodschappen!_ 💜
```

Is alles in huis: `_Alles is al in huis._`.

Uitnodiging (`src/lib/whatsapp/tekst.ts`):

```
❤️ *TRICKY GEZINSHELPER* ❤️
_💌 Uitnodiging · Gezin Bleys_
━━━━━━━━━━━━━━━━

Kom erbij in de Gezinshelper van *Gezin Bleys*: samen het weekmenu, de winkellijst, de taken en de agenda.

👉 https://tricky-gezinshelper.vercel.app/join/ABCDEFGH23

_Tik op de link en log in met je e-mailadres. Geen wachtwoord nodig._
```

Vandaag (`vandaagTekst`); een deel zonder inhoud valt weg. De sportstreak staat er alleen bij als de week al gehaald is, of met `> 🍣 Sushi-avond is vrijgespeeld! 🎉` als de beloning gewonnen is:

```
❤️ *TRICKY GEZINSHELPER* ❤️
_☀️ Vandaag · dinsdag 15 december_
━━━━━━━━━━━━━━━━

🐟 *Eten*
> Zalm met prei en room

⏰ *Gepland*
> 16:30 – 17:15 Zwemles · Leni

🏃 *Sport*
> Dansen · Laurie, Leni

📌 *Taken*
> Vuilnis buiten zetten · Patriek ✅

🔥 *Sportstreak*
> Iedereen haalde zijn weekdoel!
> 2 van 5 weken voor 🍣 Sushi-avond

💜 _Fijne dag!_ 💜
```

Weekmenu (`menuTekst`), zeven dagen vanaf vandaag, met de emoji van de soort (🐟 🥦 🍗 🥩 🍟):

```
❤️ *TRICKY GEZINSHELPER* ❤️
_🍽️ Weekmenu · 15 – 21 december_
━━━━━━━━━━━━━━━━

🐟 *Dinsdag 15 · vandaag*
> Zalm met prei en room

🥦 *Woensdag 16*
> Pasta pesto met courgette _(glutenvrij)_

💜 _Smakelijk!_ 💜
```

Een dag zonder gerecht: `> nog te kiezen`. `_(glutenvrij)_` staat erbij als de glutenvrije aanpassing nodig is.

Weekplanning (`agendaTekst`), de zeven dagen die op het scherm staan, met het filter per gezinslid:

```
❤️ *TRICKY GEZINSHELPER* ❤️
_🗓️ Weekplanning · 15 – 21 december_
━━━━━━━━━━━━━━━━

🗓️ *Dinsdag 15 · vandaag*
> 🕒 16:30 – 17:15 Tandarts · An, Bram
> 📌 Vuilnis buiten zetten · Bram
> 🏃 Dansen · An
> 🐟 Zalm met prei en room

🗓️ *Woensdag 16*
_niets gepland_

💜 _Fijne week samen!_ 💜
```

Klaar = ✅ in plaats van 🕒, 📌 of 🏃. Het gerecht staat er alleen bij zonder filter, met de emoji van de soort.

Taken (`takenTekst`), alleen de dagen met taken: titel `_✅ Taken · 14 – 20 december_`, dezelfde regels, eerst `🗓️ *Nog van vorige week*`, en onderaan `💜 _Samen is het zo gedaan!_ 💜`. Zonder taken: `_Geen taken gepland._`.

 Delen gaat via `https://wa.me/?text=<tekst>`.

## Taken en agenda

- Elk gezinslid heeft een kleur; taken en activiteiten tonen de avatars (initialen) van wie het doet. Klaar = volle kleur, open = lichte kleur.
- Standaard taaksjablonen: Hout naar binnen halen, Hout klieven, Gras maaien, Afspraak maken elektricien, Bladeren opruimen, Vuilnis buiten zetten, Ramen wassen, Auto naar garage.
- Scherm `/taken` (code: `src/lib/planning`, met tests): deze week of volgende week, filter per gezinslid, taken per dag. Tik op het vakje om af te vinken, op de tekst om aan te passen of te verwijderen. Nieuwe taak met de zwevende plusknop: titel (of een sjabloon), dag, wie, "Elke week opnieuw" en "Bewaar bij Snel kiezen". Sjablonen verwijder je met "Aanpassen".
- Herhalende taken staan elke maandag weer open. Die van volgende week kan je nog niet afvinken.
- Een eenmalige taak die vorige week niet klaar raakte, blijft bovenaan staan onder "Nog van vorige week" tot ze klaar is.
- Live: wat de ene toevoegt of afvinkt, ziet de andere meteen.
- Scherm `/agenda` (`src/lib/planning/agenda.ts`, met tests): een weekbalk met zeven dagen vanaf vandaag en een stip per dag (oranje = nog iets open, groen = alles klaar). Met de pijlen ga je een week terug of zo ver vooruit als je wil. Per dag eerst wat de hele dag duurt, dan op uur, dan de taken, dan de sport (gepland, en wat zonder planning gedaan is), en onderaan het gerecht uit het weekmenu (tik = recept). Filter per gezinslid; het gerecht staat er alleen bij "Iedereen" en telt niet mee voor de stip. Taken en sport vink je hier ook af; sport alleen van deze week tot en met vandaag. Het weekmenu loopt zeven dagen vooruit en sport plannen kan tot en met volgende week: verder vooruit staan er alleen activiteiten en taken.
- Activiteit: titel, datum, van en tot (mag leeg: hele dag; tot vroeger dan van = de dag erna), wie. Toevoegen met de zwevende plusknop of "Niets gepland +", aanpassen of verwijderen door op de tekst te tikken.
- Google Agenda-link: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=<titel>&details=<namen>&dates=<begin>/<eind>` (met uur: `YYYYMMDDTHHMM00`, zonder uur: de hele dag; zonder einduur: één uur; tijdzone `ctz=Europe/Brussels`). Code: `src/lib/planning/google.ts`. Openen met het kalendertje naast de activiteit; er gaat niets vanzelf naar Google.

## Sport en streak

- Elk gezinslid heeft een weekdoel (aantal keer sporten). In de demo: Patriek 0, Ineke 0, Laurie 3, Leni 3. Een doel 0 telt niet mee.
- Scherm `/sport` (code: `src/lib/sport`, met tests): een ring per gezinslid (gedaan tegenover weekdoel), ook op Vandaag. Tot vier naast elkaar, anders gelijk verdeeld op aantal (`ringRijen`): 5 = 3 + 2, 6 = 3 + 3. Op een smalle gsm worden de ringen wat kleiner. Leden met een account (de ouders) komen eerst. Tik op een ring om voor die persoon af te vinken. Kies de dag (deze week, niet in de toekomst) en tik op de sporten. Elke sport op elke dag telt één keer. Met "Sporten aanpassen" voeg je er toe of haal je er weg; wat al gelogd is, blijft tellen.
- Elk gezinslid met een account mag voor iedereen plannen en afvinken, ook voor kinderen zonder account.
- Plannen: kies een gezinslid, een dag van deze of volgende week en tik op de sport. Met "Ook voor" plan je in één keer voor meer gezinsleden. Voor een dag die nog komt is het altijd plannen; vandaag kies je tussen "Al gedaan" en "Nog plannen"; een voorbije dag kan je alleen afvinken.
- Geplande sport telt pas mee voor de ring, het weekdoel en de streak als ze afgevinkt is. Afvinken kan op Sport (onder "Gepland op …" of door op de sport te tikken) en voor vandaag ook op Vandaag. Een geplande sport weghalen laat een vinkje staan.
- Dagstrip: per dag een bolletje per gezinslid in zijn kleur. Vol = gesport, open = gepland.
- Anders dan in de demo is er geen status "bezig" en geen herhaling.
- Weekdoelen: de beheerder past ze voor iedereen aan, een ander lid alleen dat van zichzelf.
- Een week is **gehaald** als elk gezinslid met een doel minstens zijn doel haalde. Heeft niemand een doel, dan telt de week niet.
- Een gehaalde week telt **meteen** mee, ook midden in de week: `goed + 1`, een vlam erbij, en de beloning is vrijgespeeld als het aantal bereikt is. Dat staat op Sport, op Vandaag en in het WhatsApp-bericht van vandaag.
  - De lopende week wordt berekend (`streakMetWeek`), niet bewaard. Vinkt iemand een sport terug uit of gaat een doel omhoog, dan valt ze terug tot het weer klopt. Op maandag telt de database ze één keer; daarna verandert ze niet meer.
  - Kies je een nieuwe beloning nadat de oude met de lopende week gewonnen is, dan is die week opgebruikt: ze telt niet ook voor de nieuwe.
  - Een gemiste week telt pas als de week voorbij is.
- Afsluiten gebeurt in de database (`streak_afsluiten`) zodra iemand vanaf maandag het scherm Sport of Vandaag opent, en vóór een weekdoel verandert. Was er een paar weken niemand, dan worden die weken alsnog beoordeeld op wat er gelogd is. Begint een gezin midden in een week, dan telt die week alleen mee als ze gehaald is, nooit als misser.
- Bij het afsluiten van een week:
  - gehaald: `goed + 1`, anders `gemist + 1`; de week komt in `reeks`
  - `gemist > max_gemist` (standaard 2): streak gebroken, `goed`, `gemist` en `reeks` terug op 0, bericht "De streak is gebroken. Jullie beginnen opnieuw."
  - `goed >= weken van de beloning`: beloning gewonnen, `beste` bijwerken
  - hoogstens 8 weken terug; een week zonder sport telt als gemist
  - zonder gekozen beloning, of zolang een gewonnen beloning niet vervangen is, staat de streak stil
- Beloningen: 🍣 Sushi-avond (5 weken), 🎳 Bowling (5), 🎬 Film-avond (4), 🏰 Maand Disney+ (6), 📺 Maand Netflix (6). Het gezin kan ze aanpassen met de knop "Beloningen" op Sport: een andere kiezen (na bevestiging, want de telling begint opnieuw), het aantal weken (1–12), zelf een beloning toevoegen of wissen, en hoeveel weken je mag missen (0–4).
- Winscherm: bovenaan Sport met de beloning, "Vertel het in WhatsApp" (`gewonnenTekst`) en "Kies een nieuwe beloning". Tot dan staat de streak stil.

## Huisstijl

Uit de demo en de mockups "Donkere modus en naam" en "Logo-ideeën".

| Token | Licht | Donker |
| --- | --- | --- |
| `bg` | `#FFF4E4` | `#111722` |
| `card` | `#FFFCF7` | `#1A2230` |
| `ink` | `#3A2410` | `#E9EFFA` |
| `muted` | `#7A6250` | `#98A8C2` |
| `line` | `#EBD9BF` | `#2F3B50` |
| `accent` | `#C9401A` | `#FF7A59` |
| `on-accent` | `#FFFFFF` | `#1A1008` |

- Soortkleuren (licht, achtergrond/tekst): vis `#DCE9F2`/`#1F4E6B`, veg `#DDEBDD`/`#256036`, kip `#F6E6C8`/`#7A4E0C`, vlees `#F2D9D2`/`#8A2F1D`, friet `#F6E9B8`/`#6B5410`. Donkere varianten staan in de demo.
- Gezinskleuren (licht, fel, tekst): 0 blauw `#D6E4FA`/`#4A90E2`/`#1B4A8A`, 1 roze `#F8DCEB`/`#E5509A`/`#8A2260`, 2 oranje `#FBE3CC`/`#F28C28`/`#8A4A0E`, 3 turquoise `#D3EEE9`/`#1FA894`/`#14665A`.
- Letters: Nunito Sans voor alles; het woordmerk "TRICKY" (klein, ruim gespatieerd) boven "GEZINSHELPER" (accentkleur) in Chakra Petch 600/700.
- Logo: een hart in vier kwadranten in de vier gezinskleuren, met doorzichtige naden ertussen. Component `src/components/Logo.tsx`; favicon `src/app/icon.svg`; app-icoon op de gsm `src/app/apple-icon.png` (iPhone, 180 px) en `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (Android), op een crème achtergrond `#FFF4E4`. Manifest `src/app/manifest.ts`: naam "Tricky Gezinshelper", op het startscherm "Gezinshelper".
- Tegels met afgeronde hoeken (20–26 px), foto van het gerecht als bord in een cirkel rechtsboven, WhatsApp-knop groen `#25D366`.
- Mobiel eerst: max-breedte 520 px, raakvlakken minstens 44 px, `prefers-reduced-motion` respecteren, alle knoppen met een `aria-label`.

### Onderdelen

Alles is te zien op `/stijl` (open zonder login, met verzonnen namen). De kleuren staan als CSS-variabelen in `src/app/globals.css`.

| Onderdeel | Bestand | Gebruik |
| --- | --- | --- |
| Button | `src/components/Button.tsx` | Varianten `primair`, `rand` en `tekst`; `knopKlasse()` voor een link die er als een knop uitziet |
| Card | `src/components/Card.tsx` | Kaart met afgeronde hoeken |
| Tile | `src/components/Tile.tsx` | Gerechttegel in de kleur van de soort, met foto of emoji als bord; `groot` voor vandaag (in een raster van twee kolommen) |
| Avatar, AvatarStapel | `src/components/Avatar.tsx` | Rondje in de gezinskleur met één letter, of twee als namen met dezelfde letter beginnen |
| Sheet | `src/components/Sheet.tsx` | Paneel van onder; sluit met de knop, Escape of een tik ernaast |
| LedenFilter, WieKiezer | `src/components/Leden.tsx` | Filter per gezinslid; een of meer gezinsleden aanduiden |
| PlanRij | `src/components/PlanRij.tsx` | Taak of activiteit in de kleur van wie ze doet |
| PlusKnop | `src/components/PlusKnop.tsx` | Zwevende plusknop; geef de pagina onderaan `pb-44` |
| NavBar | `src/components/NavBar.tsx` | Zwevende onderbalk; geef de pagina onderaan `pb-24`. Toont alleen de schermen die in `KLAAR` staan (`src/lib/navigatie.ts`): zet een nieuw scherm daarbij zodra het klaar is. Gerechten hoort bij Menu, Instellingen bij Vandaag |
| ThemaKeuze | `src/components/ThemaKeuze.tsx` | Systeem, Licht of Donker; per toestel bewaard in `localStorage` (`thema`). Staat in Instellingen |
| Ring, RingBeeld | `src/components/Ring.tsx` | Sportring als knop (Sport) of alleen als beeld (Vandaag) |
