import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { knopKlasse } from "@/components/Button";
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
      <Kop titel="Gerechten" terug={{ href: "/menu", naam: "Weekmenu" }}>
        <Link href="/gerechten/nieuw" className={knopKlasse("rand")}>
          + Nieuw
        </Link>
      </Kop>
      <Link href="/gerechten/importeren" className={knopKlasse("rand")}>
        🔗 Importeer van link
      </Link>
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
