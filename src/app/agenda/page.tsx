import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { plusDagen, vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { getActiviteiten, getLeden, getTaken } from "@/lib/planning/server";
import { maandagVan } from "@/lib/planning/taken";
import { Agenda } from "./Agenda";

export const metadata: Metadata = { title: "Agenda · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const nu = vandaag();
  // Taken ook van de voorbije week, want zo ver kan je terugkijken.
  const [activiteiten, taken, leden] = await Promise.all([getActiviteiten(ctx, nu), getTaken(ctx, maandagVan(plusDagen(nu, -7))), getLeden(ctx)]);
  return (
    <>
      <Live tabel="activiteiten" gezinId={ctx.gezin.id} />
      <Live tabel="taken" gezinId={ctx.gezin.id} />
      <Agenda activiteiten={activiteiten} taken={taken} leden={leden} vandaag={nu} />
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
