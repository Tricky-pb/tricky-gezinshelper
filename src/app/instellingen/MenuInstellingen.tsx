"use client";
import { startTransition, useOptimistic, useState } from "react";
import { Card } from "@/components/Card";
import { SOORTEN } from "@/lib/gerechten/gerecht";
import { zetMenuInstellingen } from "@/lib/menu/acties";
import { MENU_SOORTEN, uitlegAantallen, VOORKEUZES, VRIJE_DAGEN, zelfdeAantallen, type Aantallen } from "@/lib/menu/menu";

type Keuze = { aantallen: Aantallen; glutenvrij: boolean };

const rond = "grid size-11 place-items-center rounded-full border border-line bg-bg text-2xl font-bold disabled:opacity-40";

export function MenuInstellingen(opgeslagen: Keuze) {
  const [keuze, toonAlvast] = useOptimistic(opgeslagen, (oud: Keuze, deel: Partial<Keuze>) => ({ ...oud, ...deel }));
  const [fout, setFout] = useState("");
  const { aantallen, glutenvrij } = keuze;

  // Stuur alleen wat wijzigt, zodat twee snelle tikken elkaar niet overschrijven.
  const bewaar = (deel: Partial<Keuze>) => {
    setFout("");
    startTransition(async () => {
      toonAlvast(deel);
      try {
        const uit = await zetMenuInstellingen(deel);
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
    });
  };
  const zet = (soort: keyof Aantallen, n: number) => bewaar({ aantallen: { ...aantallen, [soort]: n } });

  return (
    <>
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-extrabold">Hoeveel dagen per soort?</h2>
        <div role="group" aria-label="Voorkeuzes" className="flex flex-wrap gap-2">
          {VOORKEUZES.map((v) => {
            const aan = zelfdeAantallen(v.aantallen, aantallen);
            return (
              <button
                key={v.naam}
                type="button"
                aria-pressed={aan}
                onClick={() => bewaar({ aantallen: v.aantallen })}
                className={`min-h-11 rounded-full border px-4 text-sm font-bold ${aan ? "border-accent bg-accent text-on-accent" : "border-line bg-bg"}`}
              >
                {v.naam}
              </button>
            );
          })}
        </div>
        <ul className="flex flex-col gap-2">
          {MENU_SOORTEN.map((s) => (
            <li key={s} className="flex items-center gap-3 rounded-2xl p-2 pl-4 font-bold" style={{ background: `var(--${s})`, color: `var(--${s}-tekst)` }}>
              <span className="flex-1">
                {SOORTEN[s].emoji} {SOORTEN[s].naam}
              </span>
              <button type="button" aria-label={`Minder ${SOORTEN[s].naam}`} disabled={aantallen[s] <= 0} onClick={() => zet(s, aantallen[s] - 1)} className={rond}>
                −
              </button>
              <output aria-label={`Aantal dagen ${SOORTEN[s].naam}`} className="w-6 text-center text-xl font-extrabold">
                {aantallen[s]}
              </output>
              <button type="button" aria-label={`Meer ${SOORTEN[s].naam}`} disabled={aantallen[s] >= VRIJE_DAGEN} onClick={() => zet(s, aantallen[s] + 1)} className={rond}>
                +
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="text-sm text-muted">
          {uitlegAantallen(aantallen)}
        </p>
      </Card>

      <Card>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            role="switch"
            checked={glutenvrij}
            onChange={(e) => bewaar({ glutenvrij: e.target.checked })}
            className="size-6 shrink-0 accent-(--accent)"
          />
          <span>
            <span className="block text-lg font-extrabold">Glutenvrij</span>
            <span className="text-sm text-muted">Alleen gerechten die glutenvrij zijn of glutenvrij te maken zijn.</span>
          </span>
        </label>
      </Card>
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}
    </>
  );
}
