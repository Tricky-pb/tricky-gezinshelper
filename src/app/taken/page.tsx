import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { getLeden, getSjablonen, getTaken } from "@/lib/planning/server";
import { maandagVan } from "@/lib/planning/taken";
import { Taken } from "./Taken";

export const metadata: Metadata = { title: "Taken · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const nu = vandaag();
  const dezeWeek = maandagVan(nu);
  const [taken, leden, sjablonen] = await Promise.all([getTaken(ctx, dezeWeek), getLeden(ctx), getSjablonen(ctx)]);
  return (
    <>
      <Live tabel="taken" gezinId={ctx.gezin.id} />
      <Taken taken={taken} leden={leden} sjablonen={sjablonen} vandaag={nu} dezeWeek={dezeWeek} />
    </>
  );
}

export default function TakenPage() {
  return (
    <main className="flex flex-col gap-5 pb-44">
      <Kop titel="Taken" />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/taken" />
    </main>
  );
}
