// Het startscherm: wat eten we, wat staat er vandaag op het programma, en hoe ver staan we met sport.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { knopKlasse } from "@/components/Button";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { TegelLabel, Tile } from "@/components/Tile";
import { Woordmerk } from "@/components/Woordmerk";
import { dagLang, groet, plusDagen, vandaag } from "@/lib/datum";
import { SOORTEN } from "@/lib/gerechten/gerecht";
import { eisGezin } from "@/lib/gezin/server";
import { moetAangepast } from "@/lib/menu/menu";
import { getWeekmenu, type Dag } from "@/lib/menu/server";
import { getActiviteiten, getLeden, getTaken } from "@/lib/planning/server";
import { maandagVan } from "@/lib/planning/taken";
import { geplandOpDag, weekGehaald } from "@/lib/sport/sport";
import { streakMetWeek } from "@/lib/sport/streak";
import { getSporten, getSportLeden, getSportLogs, getSportPlanning, getStreak } from "@/lib/sport/server";
import { Programma } from "./Programma";
import { SportKaart } from "./SportKaart";

export const metadata: Metadata = { title: "Vandaag · Tricky Gezinshelper" };

function Eten({ dag, glutenvrij }: { dag: Dag; glutenvrij: boolean }) {
  const g = dag.gerecht;
  return (
    <div className="grid grid-cols-2">
      <Tile
        groot
        soort={dag.soort}
        label="Vandaag op het menu"
        titel={g?.naam ?? "Nog geen gerecht"}
        foto={g?.foto ?? undefined}
        emoji={g?.emoji}
        onder={
          <span className="flex w-full flex-wrap items-center gap-1.5">
            {g?.bereidingstijd_min && <TegelLabel>⏱ {g.bereidingstijd_min} min</TegelLabel>}
            {g && moetAangepast(glutenvrij, g) && <TegelLabel>glutenvrij aanpassen</TegelLabel>}
            <Link href={g ? `/gerechten/${g.id}` : "/menu"} className={knopKlasse("primair", "ml-auto !rounded-full")}>
              {g ? "Recept" : "Naar het weekmenu"}
            </Link>
          </span>
        }
      >
        <TegelLabel>
          {SOORTEN[dag.soort].emoji} {SOORTEN[dag.soort].naam}
        </TegelLabel>
      </Tile>
    </div>
  );
}

async function Inhoud() {
  const ctx = await eisGezin();
  const nu = vandaag();
  const week = maandagVan(nu);
  const [{ dagen }, taken, activiteiten, leden, sport, logs, sporten, planning, { streak: afgesloten }] = await Promise.all([
    getWeekmenu(ctx),
    getTaken(ctx, week),
    getActiviteiten(ctx, nu),
    getLeden(ctx),
    getSportLeden(ctx),
    getSportLogs(ctx, week),
    getSporten(ctx),
    getSportPlanning(ctx, nu, nu),
    getStreak(ctx, week),
  ]);
  const streak = streakMetWeek(afgesloten, weekGehaald(sport.leden, logs), week);
  const eten = dagen.find((d) => d.datum === nu);
  const morgen = dagen.find((d) => d.datum === plusDagen(nu, 1))?.gerecht;

  return (
    <>
      <Live tabel={["weekmenu", "taken", "activiteiten", "sport_logs", "sport_planning", "streaks"]} gezinId={ctx.gezin.id} />
      <div>
        <h1 className="text-3xl font-extrabold leading-tight">{groet()}</h1>
        <p className="text-muted">{dagLang(nu)}</p>
      </div>
      {eten && <Eten dag={eten} glutenvrij={ctx.gezin.glutenvrij} />}
      <Programma
        activiteiten={activiteiten}
        taken={taken}
        sport={geplandOpDag(planning, logs, sporten, leden, nu)}
        leden={leden}
        vandaag={nu}
        streak={streak}
        eten={eten?.gerecht ? { soort: eten.soort, naam: eten.gerecht.naam, glutenvrijAangepast: moetAangepast(ctx.gezin.glutenvrij, eten.gerecht) } : null}
      />
      <SportKaart leden={sport.leden} logs={logs} streak={streak} />
      {morgen && (
        <Link href={`/gerechten/${morgen.id}`} className="flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3">
          <span aria-hidden="true" className="text-2xl">
            {morgen.emoji}
          </span>
          <span className="min-w-0">
            <span className="block text-sm text-muted">Morgen eten we</span>
            <span className="block font-bold">{morgen.naam}</span>
          </span>
        </Link>
      )}
    </>
  );
}

export default function VandaagPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <header className="flex items-center justify-between gap-3">
        <Woordmerk />
        <Link href="/instellingen" aria-label="Instellingen" className="grid size-12 shrink-0 place-items-center rounded-full border border-line bg-card">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
            <circle cx="16" cy="7" r="2.5" />
            <circle cx="8" cy="17" r="2.5" />
          </svg>
        </Link>
      </header>
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/vandaag" />
    </main>
  );
}
