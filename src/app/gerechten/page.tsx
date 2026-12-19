import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { getGerechten } from "@/lib/gerechten/server";
import { eisGezin } from "@/lib/gezin/server";
import { Gerechtenboek } from "./Gerechtenboek";

export const metadata: Metadata = { title: "Gerechten · Tricky Gezinshelper" };

async function Inhoud() {
  const { supabase, gezin } = await eisGezin();
  return <Gerechtenboek gerechten={await getGerechten(supabase, gezin.id)} glutenvrij={gezin.glutenvrij} />;
}

export default function GerechtenPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Gerechten" terug={{ href: "/", naam: "Start" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
