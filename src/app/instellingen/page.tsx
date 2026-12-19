// Instellingen van het weekmenu. De rest (gezin, leden, uitnodigen, thema) staat voorlopig op "/".
import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { NavBar } from "@/components/NavBar";
import { eisGezin } from "@/lib/gezin/server";
import { leesAantallen, uitlegVoorstel } from "@/lib/menu/menu";
import { getWeekmenu } from "@/lib/menu/server";
import { NieuwVoorstel } from "../menu/NieuwVoorstel";
import { MenuInstellingen } from "./MenuInstellingen";

export const metadata: Metadata = { title: "Instellingen · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const { dagen } = await getWeekmenu(ctx);
  return (
    <>
      <MenuInstellingen aantallen={leesAantallen(ctx.gezin.menu_aantallen)} glutenvrij={ctx.gezin.glutenvrij} />
      <p className="text-muted">Dit geldt voor het hele gezin, vanaf het volgende voorstel. Het menu van nu blijft staan tot je een nieuw voorstel maakt.</p>
      <NieuwVoorstel uitleg={uitlegVoorstel(dagen)} naarMenu />
    </>
  );
}

export default function InstellingenPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Menu instellen" terug={{ href: "/menu", naam: "Weekmenu" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/menu" />
    </main>
  );
}
