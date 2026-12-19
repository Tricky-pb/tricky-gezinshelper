import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { eisGezin } from "@/lib/gezin/server";
import { Importeren } from "./Importeren";

export const metadata: Metadata = { title: "Recept importeren · Tricky Gezinshelper" };
export const maxDuration = 30;

async function Inhoud() {
  const { gezin } = await eisGezin();
  return <Importeren gezinId={gezin.id} />;
}

export default function ImporterenPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Importeer van link" terug={{ href: "/gerechten", naam: "Gerechten" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
