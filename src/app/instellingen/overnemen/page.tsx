import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { eisGezin } from "@/lib/gezin/server";
import { Overnemen } from "./Overnemen";

export const metadata: Metadata = { title: "Demo overnemen · Tricky Gezinshelper" };

async function Inhoud() {
  const { gezin } = await eisGezin();
  return <Overnemen gezinId={gezin.id} />;
}

export default function OvernemenPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Gegevens uit de demo" terug={{ href: "/instellingen", naam: "Instellingen" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
