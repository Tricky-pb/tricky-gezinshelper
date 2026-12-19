import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { plusDagen, vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { moetAangepast } from "@/lib/menu/menu";
import { getWeekmenu, leesRijen } from "@/lib/menu/server";
import type { EtenOpDag } from "@/lib/planning/agenda";
import { getActiviteiten, getLeden, getTaken } from "@/lib/planning/server";
import { maandagVan } from "@/lib/planning/taken";
import { getSporten, getSportLogs, getSportPlanning } from "@/lib/sport/server";
import { Agenda } from "./Agenda";

export const metadata: Metadata = { title: "Agenda · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const nu = vandaag();
  // Ook van de voorbije week, want zo ver kan je terugkijken. Sport plannen kan tot en met volgende week.
  const eerst = plusDagen(nu, -7);
  const [activiteiten, taken, leden, sporten, logs, planning, menu, oudMenu] = await Promise.all([
    getActiviteiten(ctx, nu),
    getTaken(ctx, maandagVan(eerst)),
    getLeden(ctx),
    getSporten(ctx),
    getSportLogs(ctx, eerst, nu),
    getSportPlanning(ctx, eerst, plusDagen(nu, 14)),
    getWeekmenu(ctx),
    leesRijen(ctx, [eerst, plusDagen(nu, -1)]),
  ]);
  const voorbij = oudMenu.map((r) => ({ ...r, gerecht: menu.gerechten.find((g) => g.id === r.gerecht_id) }));
  const eten = [...voorbij, ...menu.dagen].flatMap(({ datum, soort, gerecht: g }): EtenOpDag[] =>
    g ? [{ datum, soort, id: g.id, naam: g.naam, emoji: g.emoji, foto: g.foto, minuten: g.bereidingstijd_min, glutenvrijAangepast: moetAangepast(ctx.gezin.glutenvrij, g) }] : [],
  );
  return (
    <>
      <Live tabel={["activiteiten", "taken", "sport_logs", "sport_planning", "weekmenu"]} gezinId={ctx.gezin.id} />
      <Agenda activiteiten={activiteiten} taken={taken} leden={leden} sporten={sporten} logs={logs} planning={planning} eten={eten} vandaag={nu} />
    </>
  );
}

export default function AgendaPage() {
  return (
    <main className="flex flex-col gap-5 pb-44">
      <Kop titel="Agenda" />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/agenda" />
    </main>
  );
}
