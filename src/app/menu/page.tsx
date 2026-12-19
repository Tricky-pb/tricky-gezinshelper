import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { knopKlasse } from "@/components/Button";
import { Kop } from "@/components/Kop";
import { NavBar } from "@/components/NavBar";
import { periode } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { uitlegVoorstel } from "@/lib/menu/menu";
import { getWeekmenu } from "@/lib/menu/server";
import { NieuwVoorstel } from "./NieuwVoorstel";
import { Weekmenu } from "./Weekmenu";

export const metadata: Metadata = { title: "Weekmenu · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const { dagen, gerechten } = await getWeekmenu(ctx);
  return (
    <>
      <p className="-mt-3 text-muted">
        {periode(dagen[0].datum, dagen[dagen.length - 1].datum)}
        {ctx.gezin.glutenvrij && " · glutenvrij staat aan"}
      </p>
      <Weekmenu dagen={dagen} gerechten={gerechten} glutenvrij={ctx.gezin.glutenvrij} />
      <NieuwVoorstel uitleg={uitlegVoorstel(dagen)} />
      <div className="grid grid-cols-2 gap-3">
        <Link href="/gerechten" className={knopKlasse("rand")}>
          📖 Gerechten
        </Link>
        <Link href="/instellingen" className={knopKlasse("rand")}>
          ⚙️ Instellen
        </Link>
      </div>
    </>
  );
}

export default function MenuPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Weekmenu" />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/menu" />
    </main>
  );
}
