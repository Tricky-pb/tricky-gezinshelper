import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { getGerechten } from "@/lib/gerechten/server";
import { eisGezin } from "@/lib/gezin/server";
import { TerugzetKnop } from "../TerugzetKnop";
import { Definitief } from "./Definitief";

export const metadata: Metadata = { title: "Verwijderde gerechten · Tricky Gezinshelper" };

async function Inhoud() {
  const { supabase, gezin } = await eisGezin();
  const gerechten = (await getGerechten(supabase, gezin.id)).filter((g) => g.verborgen);
  if (!gerechten.length) return <p className="text-muted">Er zijn geen verwijderde gerechten.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {gerechten.map((g) => (
        <li key={g.id} className="flex items-center gap-2 rounded-2xl border border-line bg-card p-2 pl-4">
          <Link href={`/gerechten/${g.id}`} className="flex min-h-11 min-w-0 flex-1 items-center font-bold [overflow-wrap:anywhere]">
            {g.naam}
          </Link>
          <TerugzetKnop id={g.id} naam={g.naam} />
          {g.eigen && <Definitief id={g.id} naam={g.naam} />}
        </li>
      ))}
    </ul>
  );
}

export default function VerwijderdPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Verwijderde gerechten" terug={{ href: "/gerechten", naam: "Gerechten" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
