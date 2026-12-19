import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { knopKlasse } from "@/components/Button";
import { Kop } from "@/components/Kop";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { periode } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { moetAangepast, uitlegVoorstel } from "@/lib/menu/menu";
import { getWeekmenu } from "@/lib/menu/server";
import { menuTekst } from "@/lib/whatsapp/tekst";
import { NieuwVoorstel } from "./NieuwVoorstel";
import { Weekmenu } from "./Weekmenu";

export const metadata: Metadata = { title: "Weekmenu · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const { dagen, gerechten } = await getWeekmenu(ctx);
  const tekst = menuTekst(
    dagen.map(({ datum, soort, gerecht }) => ({
      datum,
      soort,
      naam: gerecht?.naam ?? null,
      glutenvrijAangepast: !!gerecht && moetAangepast(ctx.gezin.glutenvrij, gerecht),
    })),
  );
  return (
    <>
      <Live tabel="weekmenu" gezinId={ctx.gezin.id} />
      <p className="-mt-3 text-muted">
        {periode(dagen[0].datum, dagen[dagen.length - 1].datum)}
        {ctx.gezin.glutenvrij && " · glutenvrij staat aan"}
      </p>
      <Weekmenu dagen={dagen} gerechten={gerechten} glutenvrij={ctx.gezin.glutenvrij} />
      <Link href="/winkellijst" className={knopKlasse()}>
        🛒 Winkellijst
      </Link>
      <NieuwVoorstel uitleg={uitlegVoorstel(dagen)} />
      <WhatsAppKnop tekst={tekst}>Deel het weekmenu</WhatsAppKnop>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/gerechten" className={knopKlasse("rand")}>
          📖 Gerechten
        </Link>
        <Link href="/instellingen#weekmenu" className={knopKlasse("rand")}>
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
