import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { getGerecht } from "@/lib/gerechten/server";
import { eisGezin } from "@/lib/gezin/server";
import { GerechtForm } from "../../GerechtForm";

export const metadata: Metadata = { title: "Gerecht aanpassen · Tricky Gezinshelper" };

async function Inhoud({ params }: { params: PageProps<"/gerechten/[id]/aanpassen">["params"] }) {
  const { id } = await params;
  const { supabase, gezin } = await eisGezin();
  const gerecht = await getGerecht(supabase, gezin.id, decodeURIComponent(id));
  if (!gerecht?.eigen) notFound();
  return (
    <>
      <Kop titel="Aanpassen" terug={{ href: `/gerechten/${gerecht.id}`, naam: "Recept" }} />
      <GerechtForm gezinId={gezin.id} gerecht={gerecht} />
    </>
  );
}

export default function AanpassenPage(props: PageProps<"/gerechten/[id]/aanpassen">) {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud params={props.params} />
      </Suspense>
    </main>
  );
}
