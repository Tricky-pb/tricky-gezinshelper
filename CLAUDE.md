# Tricky Gezinshelper

Gezinsapp: weekmenu, gerechtenboek, winkellijst, taken, agenda en sport met een vlam-streak, voor het hele gezin samen.
Eigen repo, eigen Supabase-database (EU, Ierland: eu-west-1) en eigen Vercel-project. Staat los van de Tricky-monorepo (`tricky-beastmode`): geen gedeelde database, geen gedeelde login.
Antwoord en schrijf in het Nederlands.

| Wat | Waar |
| --- | --- |
| App | Next.js 16 (App Router, `src/`), TypeScript, Tailwind v4, pnpm |
| Database en login | Supabase-project `tricky-gezinshelper` (magic link) |
| Online | Vercel-project `tricky-gezinshelper` (tricky-gezinshelper.vercel.app) |
| Dev | http://localhost:3010 (`pnpm dev`) |

## Mappen

- `src/app` – pagina's: `/vandaag`, `/menu`, `/gerechten`, `/winkellijst`, `/taken`, `/agenda`, `/sport`, `/instellingen`, `/login`, `/stijl`
- `src/lib/supabase` – Supabase-client (browser, server, proxy) en `database.types.ts`
- `src/lib/menu` – het weekmenu-algoritme (pure functies, met tests)
- `src/components` – gedeelde onderdelen (Button, Card, Tile, Avatar, Sheet, NavBar)
- `supabase/` – `config.jsonc`, migraties en `seed.sql` (standaardgerechten)
- `public/gerechten/` – foto's van de standaardgerechten (`<id>.jpg`)
- `docs/` – plan, database, app-specificatie, instructies voor het Claude-project
- `design/` – de HTML-mockup uit het artifact "Tricky Gezinshelper" (bron voor schermen en huisstijl)

## Commando's

- `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm check-types`, `pnpm test`
- Types opnieuw maken na een migratie: `pnpm gen-types`
- Lokale database: `supabase start`, migraties testen met `supabase db reset`

## Regels

- Werk volgens `docs/PLAN.md`, één stap per sessie, op een branch zoals `stap-2.3-weekmenu`. Vink de stap af als hij klaar en getest is.
- Elke aanpassing ook in de documentatie: `docs/PLAN.md` (stap afvinken of toevoegen), `docs/DATABASE.md` (na elke migratie) en `docs/APP.md` (functies, algoritmes, teksten). Zet daarna dezelfde versie van PLAN.md en DATABASE.md ook in de projectbestanden van het Claude-project.
- Database-wijzigingen alleen via een nieuwe migratie in `supabase/migrations`, nooit rechtstreeks in het dashboard. Na elke migratie de types opnieuw genereren.
- Alles hoort bij een **gezin**: elke gezinstabel heeft `gezin_id` en RLS via `public.is_gezinslid(gezin_id)`. Een gebruiker ziet nooit data van een ander gezin.
- Standaardgerechten (`gezin_id is null`) zijn voor iedereen leesbaar en alleen via `seed.sql` te wijzigen. Eigen gerechten horen bij één gezin.
- Gezinsleden zonder account (kinderen) mogen; bewaar van hen alleen naam en kleur.
- Het weekmenu-algoritme staat in `src/lib/menu` als pure TypeScript-functies met unit-tests. Vrijdag is altijd frietdag.
- Teksten voor WhatsApp volgen exact de formaten in `docs/APP.md` (koptekst, scheidingslijn, emoji per afdeling).
- Mobiel eerst: max-breedte 520 px, knoppen minstens 44 × 44 px, licht en donker thema.
- Geheime sleutels (`service_role`, `ANTHROPIC_API_KEY`) nooit in Git en nooit in de browser. `.env*` staat in `.gitignore`.
- Next.js 16 wijkt af van oudere versies: lees `AGENTS.md` en de docs in `node_modules/next/dist/docs/` voor je Next-code schrijft.
