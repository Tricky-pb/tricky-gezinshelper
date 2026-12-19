import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { periode } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { getWinkellijst } from "@/lib/winkellijst/server";
import { Winkellijst } from "./Winkellijst";

export const metadata: Metadata = { title: "Winkellijst · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const { items, van, tot, gerechten } = await getWinkellijst(ctx);
  return (
    <>
      <Live tabel="winkellijst_items" gezinId={ctx.gezin.id} />
      <Live tabel="weekmenu" gezinId={ctx.gezin.id} />
      <p className="-mt-3 text-muted">
        {periode(van, tot)} · {gerechten} {gerechten === 1 ? "gerecht" : "gerechten"}
      </p>
      <Winkellijst items={items} van={van} tot={tot} />
    </>
  );
}

export default function WinkellijstPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Winkellijst" terug={{ href: "/menu", naam: "Weekmenu" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/menu" />
    </main>
  );
}
