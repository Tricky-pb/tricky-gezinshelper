import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { knopKlasse } from "@/components/Button";
import { Card } from "@/components/Card";
import { Hartje } from "@/components/Hartje";
import { Kop } from "@/components/Kop";
import { SOORTEN } from "@/lib/gerechten/gerecht";
import { getGerecht } from "@/lib/gerechten/server";
import { eisGezin } from "@/lib/gezin/server";
import { TerugzetKnop } from "../TerugzetKnop";
import { VerwijderKnop } from "../VerwijderKnop";
import { FotoVervangen } from "./FotoVervangen";
import { FrequentieKeuze } from "./FrequentieKeuze";
import { Ingredienten } from "./Ingredienten";

export const metadata: Metadata = { title: "Recept · Tricky Gezinshelper" };

const chip = "rounded-full px-3 py-1.5 text-sm font-bold";

async function Recept({ params }: { params: PageProps<"/gerechten/[id]">["params"] }) {
  const { id } = await params;
  const { supabase, gezin } = await eisGezin();
  const g = await getGerecht(supabase, gezin.id, decodeURIComponent(id));
  if (!g) notFound();

  return (
    <article className="flex flex-col gap-5">
      <header
        className="flex flex-col gap-4 rounded-3xl p-5"
        style={{
          background: `linear-gradient(160deg, var(--tegel-${g.soort}-a), var(--tegel-${g.soort}-b))`,
          color: `var(--tegel-${g.soort}-tekst)`,
        }}
      >
        <div className="flex items-start justify-between">
          <span
            aria-hidden="true"
            className="grid size-40 place-items-center overflow-hidden rounded-full border-4 border-bg text-7xl"
            style={{ background: "var(--glas)", boxShadow: "var(--schaduw)" }}
          >
            {g.foto ? <Image src={g.foto} alt="" width={160} height={160} unoptimized priority className="size-full object-cover" /> : g.emoji}
          </span>
          <Hartje id={g.id} naam={g.naam} favoriet={g.favoriet} />
        </div>
        <FotoVervangen id={g.id} gezinId={gezin.id} heeftFoto={!!g.foto} />
        <h1 className="text-2xl font-extrabold leading-tight">{g.naam}</h1>
        <ul className="flex flex-wrap gap-2 text-ink">
          {g.bereidingstijd_min && (
            <li className={chip} style={{ background: "var(--glas)" }}>
              ⏱ {g.bereidingstijd_min} min
            </li>
          )}
          <li className={chip} style={{ background: "var(--glas)" }}>
            {SOORTEN[g.soort].emoji} {SOORTEN[g.soort].naam}
          </li>
          {(g.glutenvrij || g.glutenvrij_alternatief) && (
            <li className={chip} style={{ background: "var(--glas)" }}>
              {g.glutenvrij ? "glutenvrij" : "glutenvrij te maken"}
            </li>
          )}
        </ul>
      </header>

      {g.glutenvrij_alternatief && (
        <Card>
          <h2 className="text-lg font-extrabold">Glutenvrije aanpassing</h2>
          <p className="mt-1">{g.glutenvrij_alternatief}</p>
        </Card>
      )}

      <Card>
        <h2 className="text-lg font-extrabold">Ingrediënten</h2>
        {g.ingredienten.length ? <Ingredienten lijst={g.ingredienten} /> : <p className="mt-1 text-muted">Nog geen ingrediënten.</p>}
      </Card>

      <Card>
        <h2 className="text-lg font-extrabold">Bereiding</h2>
        {g.stappen.length ? (
          <ol className="mt-3 flex flex-col gap-4">
            {g.stappen.map((stap, i) => (
              <li key={i} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold"
                  style={{ background: `var(--${g.soort})`, color: `var(--${g.soort}-tekst)` }}
                >
                  {i + 1}
                </span>
                <span className="pt-1">{stap}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-1 text-muted">Nog geen stappen.</p>
        )}
        {g.bron && <p className="mt-4 text-sm text-muted">Bron: {g.bron}</p>}
      </Card>

      <Card>
        <FrequentieKeuze id={g.id} frequentie={g.frequentie} />
      </Card>

      <Link href={`/gerechten/${g.id}/aanpassen`} className={knopKlasse("rand")}>
        Gerecht aanpassen
      </Link>
      {g.aangepast && <p className="-mt-2 text-center text-sm text-muted">Dit is jullie eigen versie van dit gerecht.</p>}
      {g.verborgen ? (
        <Card className="flex flex-col gap-3">
          <p>Dit gerecht is verwijderd. Het komt niet meer in nieuwe weekmenu&apos;s.</p>
          <TerugzetKnop id={g.id} naam={g.naam} />
        </Card>
      ) : (
        <VerwijderKnop id={g.id} naam={g.naam} />
      )}
    </article>
  );
}

export default function ReceptPage(props: PageProps<"/gerechten/[id]">) {
  return (
    <main className="flex flex-col gap-4 pb-24">
      <Kop terug={{ href: "/gerechten", naam: "Gerechten" }} />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Recept params={props.params} />
      </Suspense>
    </main>
  );
}
