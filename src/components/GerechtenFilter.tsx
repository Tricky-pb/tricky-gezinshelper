"use client";
// Zoekveld, filters en tegels. Voor het gerechtenboek en om een gerecht te kiezen voor het weekmenu.
import { useState, type ReactNode } from "react";
import { filterGerechten, SOORTEN, SOORT_LIJST, type Gerecht, type Soort } from "@/lib/gerechten/gerecht";
import { TegelLabel, Tile } from "./Tile";

type Props = {
  gerechten: Gerecht[];
  glutenvrij: boolean;
  beginSoort?: Soort | null;
  /** Link of knop over de hele tegel. */
  actie: (g: Gerecht) => ReactNode;
  /** Knop linksboven op de tegel, bv. het hartje. */
  knop?: (g: Gerecht) => ReactNode;
};

const chip = (aan: boolean) =>
  `min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold ${
    aan ? "border-accent bg-accent text-on-accent" : "border-line bg-card"
  }`;

export function GerechtenFilter({ gerechten, glutenvrij, beginSoort = null, actie, knop }: Props) {
  const [zoek, setZoek] = useState("");
  const [soort, setSoort] = useState<Soort | null>(beginSoort);
  const [favoriet, setFavoriet] = useState(false);
  const treffers = filterGerechten(gerechten, { zoek, soort, favoriet, glutenvrij });

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        value={zoek}
        onChange={(e) => setZoek(e.target.value)}
        autoComplete="off"
        aria-label="Zoek een gerecht of ingrediënt"
        placeholder="Zoek een gerecht of ingrediënt"
        className="min-h-12 w-full rounded-2xl border border-line bg-card px-4 text-base"
      />
      <div role="group" aria-label="Filter" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
        <button type="button" aria-pressed={!soort && !favoriet} onClick={() => { setSoort(null); setFavoriet(false); }} className={chip(!soort && !favoriet)}>
          Alle
        </button>
        <button type="button" aria-pressed={favoriet} onClick={() => setFavoriet(!favoriet)} className={chip(favoriet)}>
          ♥ Favorieten
        </button>
        {SOORT_LIJST.map((s) => (
          <button key={s} type="button" aria-pressed={soort === s} onClick={() => setSoort(soort === s ? null : s)} className={chip(soort === s)}>
            {SOORTEN[s].emoji} {SOORTEN[s].naam}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm text-muted">
        {treffers.length} {treffers.length === 1 ? "gerecht" : "gerechten"}
        {glutenvrij && " · glutenvrij staat aan"}
      </p>
      {treffers.length ? (
        <div className="grid grid-cols-2 gap-3">
          {treffers.map(({ gerecht: g, bevat }) => (
            <Tile
              key={g.id}
              soort={g.soort}
              titel={g.naam}
              foto={g.foto ?? undefined}
              emoji={g.emoji}
              actie={actie(g)}
              onder={
                <>
                  {g.bereidingstijd_min && <TegelLabel>{g.bereidingstijd_min} min</TegelLabel>}
                  {g.glutenvrij ? (
                    <TegelLabel>glutenvrij</TegelLabel>
                  ) : (
                    g.glutenvrij_alternatief && (
                      <TegelLabel>
                        <span aria-hidden="true">glutenvrij*</span>
                        <span className="sr-only">glutenvrij te maken</span>
                      </TegelLabel>
                    )
                  )}
                  {bevat && <TegelLabel>bevat: {bevat}</TegelLabel>}
                </>
              }
            >
              {knop?.(g)}
            </Tile>
          ))}
        </div>
      ) : (
        <p className="rounded-3xl border border-line bg-card p-5 text-muted">Niets gevonden. Probeer een andere zoekterm of filter.</p>
      )}
    </div>
  );
}
