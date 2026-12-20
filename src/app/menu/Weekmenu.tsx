"use client";
// De zeven tegels van het weekmenu: punaise, verslepen (ook met de pijltjes) en opties per dag.
import { startTransition, useOptimistic, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { Button, knopKlasse } from "@/components/Button";
import { GerechtenFilter } from "@/components/GerechtenFilter";
import { Sheet } from "@/components/Sheet";
import { TegelLabel, Tile } from "@/components/Tile";
import { dagKort, dagnaam } from "@/lib/datum";
import { kanGlutenvrij, SOORTEN, type Gerecht } from "@/lib/gerechten/gerecht";
import { kiesVoorDag, verwisselDagen, wisselGerecht, zetOpWinkellijst, zetVast, type MenuUitslag } from "@/lib/menu/acties";
import { moetAangepast } from "@/lib/menu/menu";
import type { Dag } from "@/lib/menu/server";

type Props = { dagen: Dag[]; gerechten: Gerecht[]; glutenvrij: boolean };

const rond = "relative z-1 grid size-11 place-items-center rounded-full text-ink";

/** Zet de gerechten van twee dagen om; de datums blijven op hun plaats. */
function verwissel(dagen: Dag[], a: string, b: string): Dag[] {
  const van = dagen.find((d) => d.datum === a);
  const naar = dagen.find((d) => d.datum === b);
  if (!van || !naar) return dagen;
  return dagen.map((d) => (d === van ? { ...naar, datum: a } : d === naar ? { ...van, datum: b } : d));
}

export function Weekmenu({ dagen: opgeslagen, gerechten, glutenvrij }: Props) {
  const [dagen, toonAlvast] = useOptimistic(opgeslagen);
  const [open, setOpen] = useState<string | null>(null);
  const [kiezen, setKiezen] = useState(false);
  const [melding, setMelding] = useState("");
  const [fout, setFout] = useState("");
  const [sleep, setSleep] = useState<{ datum: string; dx: number; dy: number; boven: string | null } | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const raster = useRef<HTMLDivElement>(null);
  const dag = dagen.find((d) => d.datum === open);

  function doe(actie: () => Promise<MenuUitslag>, alvast?: Dag[]) {
    setFout("");
    startTransition(async () => {
      if (alvast) toonAlvast(alvast);
      try {
        const uit = await actie();
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
    });
  }

  const pas = (datum: string, deel: Partial<Dag>) => dagen.map((d) => (d.datum === datum ? { ...d, ...deel } : d));

  function wisselDagen(a: string, b: string) {
    const naam = dagen.find((d) => d.datum === a)?.gerecht?.naam ?? "De lege dag";
    setMelding(`${naam} staat nu op ${dagnaam(b)}.`);
    doe(() => verwisselDagen(a, b), verwissel(dagen, a, b));
  }

  function pijltje(e: KeyboardEvent, datum: string) {
    const stap = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!stap) return;
    e.preventDefault();
    const doel = dagen[dagen.findIndex((d) => d.datum === datum) + stap];
    if (!doel) return;
    wisselDagen(datum, doel.datum);
    raster.current?.querySelector<HTMLElement>(`[data-datum="${doel.datum}"] [data-greep]`)?.focus();
  }

  const dagOnder = (e: PointerEvent) =>
    document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-datum]")?.dataset.datum ?? null;

  const sluit = () => {
    setOpen(null);
    setKiezen(false);
  };

  return (
    <>
      <div ref={raster} className="grid grid-cols-2 gap-3">
        {dagen.map((d, i) => {
          const g = d.gerecht;
          const naam = dagnaam(d.datum);
          const gesleept = sleep?.datum === d.datum;
          return (
            <div
              key={d.datum}
              data-datum={d.datum}
              className={`grid rounded-[22px] ${i === 0 ? "col-span-2" : ""} ${
                sleep?.boven === d.datum && !gesleept ? "outline-3 outline-dashed outline-offset-2 outline-accent" : ""
              }`}
              style={gesleept ? { transform: `translate(${sleep.dx}px, ${sleep.dy}px)`, zIndex: 5, pointerEvents: "none", opacity: 0.92 } : undefined}
            >
              <Tile
                soort={d.soort}
                label={dagKort(d.datum)}
                titel={g?.naam ?? "Geen gerecht"}
                foto={g?.foto ?? undefined}
                emoji={g?.emoji ?? "❔"}
                groot={i === 0}
                onder={
                  <span className="flex w-full flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={d.vast}
                      aria-label={`Gerecht van ${naam} vastzetten`}
                      onClick={() => doe(() => zetVast(d.datum, !d.vast), pas(d.datum, { vast: !d.vast }))}
                      className={rond}
                      style={d.vast ? { background: "var(--accent)", color: "var(--on-accent)" } : { background: "var(--glas)" }}
                    >
                      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill={d.vast ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      data-greep
                      aria-label={`Verplaats ${naam}. Sleep, of gebruik de pijltjestoetsen.`}
                      onKeyDown={(e) => pijltje(e, d.datum)}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        start.current = { x: e.clientX, y: e.clientY };
                        setSleep({ datum: d.datum, dx: 0, dy: 0, boven: null });
                      }}
                      onPointerMove={(e) => {
                        if (!gesleept) return;
                        setSleep({ datum: d.datum, dx: e.clientX - start.current.x, dy: e.clientY - start.current.y, boven: dagOnder(e) });
                      }}
                      onPointerUp={(e) => {
                        if (!gesleept) return;
                        const doel = dagOnder(e);
                        setSleep(null);
                        if (doel && doel !== d.datum) wisselDagen(d.datum, doel);
                      }}
                      onPointerCancel={() => setSleep(null)}
                      className={`${rond} cursor-grab touch-none`}
                      style={{ background: "var(--glas)" }}
                    >
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
                        {[6, 12, 18].map((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />))}
                      </svg>
                    </button>
                    {i === 0 && g && (
                      <Link href={`/gerechten/${g.id}`} className="relative z-1 ml-auto inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-extrabold text-on-accent">
                        Recept
                      </Link>
                    )}
                  </span>
                }
                actie={
                  <button
                    type="button"
                    aria-label={`Opties voor ${naam}: ${g?.naam ?? "geen gerecht"}`}
                    onClick={() => {
                      setFout("");
                      setOpen(d.datum);
                    }}
                    className="absolute inset-0 rounded-[22px]"
                  />
                }
              >
                {i === 0 && (
                  <span className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-extrabold text-on-accent">Vandaag</span>
                    {g?.bereidingstijd_min && <TegelLabel>⏱ {g.bereidingstijd_min} min</TegelLabel>}
                  </span>
                )}
                {glutenvrij && g && !kanGlutenvrij(g) && <TegelLabel>niet glutenvrij</TegelLabel>}
              </Tile>
            </div>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        {melding}
      </p>
      {fout && !dag && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}

      <Sheet
        open={!!dag}
        titel={dag ? (kiezen ? `Kies voor ${dagnaam(dag.datum)}` : `${dagnaam(dag.datum)[0].toUpperCase()}${dagnaam(dag.datum).slice(1)}`) : ""}
        onSluit={sluit}
      >
        {dag && !kiezen && (
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-xl font-extrabold">{dag.gerecht?.naam ?? "Geen gerecht"}</p>
              <p className="text-sm text-muted">
                {SOORTEN[dag.soort].emoji} {SOORTEN[dag.soort].naam}
                {dag.gerecht?.bereidingstijd_min && ` · ${dag.gerecht.bereidingstijd_min} min`}
              </p>
              {dag.gerecht && moetAangepast(glutenvrij, dag.gerecht) && (
                <p className="mt-2 text-sm">
                  <strong>Glutenvrij:</strong> {dag.gerecht.glutenvrij_alternatief}
                </p>
              )}
            </div>
            {fout && (
              <p role="alert" className="font-bold text-danger">
                {fout}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Button variant="rand" onClick={() => doe(() => wisselGerecht(dag.datum))}>
                Wissel
              </Button>
              <Button variant="rand" onClick={() => setKiezen(true)}>
                Kies zelf
              </Button>
            </div>
            {dag.gerecht && (
              <>
                <label className="flex min-h-11 items-center gap-3 font-bold">
                  <input
                    type="checkbox"
                    checked={dag.opWinkellijst}
                    onChange={(e) => {
                      const aan = e.target.checked;
                      doe(() => zetOpWinkellijst(dag.datum, aan), pas(dag.datum, { opWinkellijst: aan }));
                    }}
                    className="size-6 accent-(--accent)"
                  />
                  Op de winkellijst
                </label>
                <Link href={`/gerechten/${dag.gerecht.id}`} onClick={sluit} className={knopKlasse()}>
                  Bekijk het recept
                </Link>
              </>
            )}
          </div>
        )}
        {dag && kiezen && (
          <GerechtenFilter
            gerechten={gerechten.filter((x) => !x.verborgen)}
            glutenvrij={glutenvrij}
            beginSoort={dag.soort}
            actie={(g) => (
              <button
                type="button"
                aria-label={`Kies ${g.naam}`}
                onClick={() => {
                  sluit();
                  doe(() => kiesVoorDag(dag.datum, g.id), pas(dag.datum, { gerecht: g, soort: g.soort, opWinkellijst: true }));
                }}
                className="absolute inset-0 rounded-[22px]"
              />
            )}
          />
        )}
      </Sheet>
    </>
  );
}
