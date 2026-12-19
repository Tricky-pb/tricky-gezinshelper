import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { eisGezin } from "@/lib/gezin/server";
import { GerechtForm } from "../GerechtForm";

export const metadata: Metadata = { title: "Nieuw gerecht · Tricky Gezinshelper" };

async function Inhoud() {
  const { gezin } = await eisGezin();
  return <GerechtForm gezinId={gezin.id} />;
}

export default function NieuwGerechtPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Nieuw gerecht" terug={{ href: "/gerechten", naam: "Gerechten" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
