# Instructies voor het Claude-project "Tricky Gezinshelper"

## Projectinstructie (plak dit in claude.ai › project › Instructies)

```
Dit is het project van Tricky Gezinshelper: een gezinsapp met weekmenu, gerechtenboek,
winkellijst, taken, agenda en sport met een vlam-streak.

- Het is een aparte app, los van de Tricky-apps Ghost Ride, Beastmode en Ticks:
  eigen GitHub-repo "tricky-gezinshelper", eigen Supabase-database (EU, Ierland)
  en eigen Vercel-project. Er is geen gedeelde data met de sport-apps.
- Techniek: Next.js 16, TypeScript, Tailwind v4, pnpm, Supabase (Postgres, Auth met
  magic link, Realtime, Storage), Vercel.
- Alles hoort bij een gezin. Een volwassene maakt het gezin en nodigt de anderen uit
  met een link; kinderen zijn gezinsleden zonder account.
- Het plan staat in docs/PLAN.md, de database in docs/DATABASE.md, de functies en
  regels in docs/APP.md. Die bestanden staan ook in de projectkennis; de versie in de
  repo is de waarheid.
- De werkende demo is het artifact "Tricky Gezinshelper" (design/gezinshelper.html).
- Schrijf en antwoord in het Nederlands (Vlaams), warm en eenvoudig, zoals de app.
- Hier plannen we, ontwerpen we en schrijven we marketing. Code schrijven doen we met
  Claude Code in de repo.
```

## Projectkennis (upload in het project)

- `docs/PLAN.md`
- `docs/DATABASE.md`
- `docs/APP.md`
- Het marketingplan "Tricky Gezinshelper marketingplan" en de presentatie "Tricky Gezinshelper presentatie"

Werk PLAN.md en DATABASE.md in het project bij telkens als Claude Code ze in de repo aanpast.

## Startzin voor elke sessie in Claude Code

Open een terminal in `C:\dev\tricky-gezinshelper`, start `claude` en typ:

> Lees CLAUDE.md en docs/PLAN.md. Voer stap 1.1 uit. Vraag het als iets niet duidelijk is. Test het, vink de stap af in docs/PLAN.md en maak een commit.

Vervang `1.1` door de volgende open stap. Een stap per sessie, op een eigen branch.

## Eerste sessie (stap 1.1 en 1.2)

De map is nog leeg, op deze bestanden na. Gebruik voor de eerste sessie deze startzin:

> Lees CLAUDE.md en docs/PLAN.md. Maak in deze map een Next.js 16-app met TypeScript, Tailwind v4, ESLint en pnpm (stap 1.1), zonder de bestaande bestanden in docs/, design/ en CLAUDE.md te overschrijven. Zet de dev-poort op 3010 en voeg Vitest toe. Maak daarna een eerste commit en push naar https://github.com/Tricky-pb/tricky-gezinshelper (branch main). Vink 1.1 en 1.2 af.
