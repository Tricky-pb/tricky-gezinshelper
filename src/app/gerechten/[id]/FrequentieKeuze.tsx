"use client";
import { startTransition, useOptimistic } from "react";
import { zetFrequentie } from "@/lib/gerechten/acties";
import { FREQUENTIES, type Frequentie } from "@/lib/gerechten/gerecht";

export function FrequentieKeuze({ id, frequentie }: { id: string; frequentie: Frequentie }) {
  const [keuze, setKeuze] = useOptimistic(frequentie);
  return (
    <fieldset>
      <legend className="text-lg font-extrabold">Hoe vaak mag dit terugkomen?</legend>
      <div className="mt-3 flex gap-1 rounded-2xl border border-line bg-bg p-1">
        {(Object.keys(FREQUENTIES) as Frequentie[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={keuze === f}
            onClick={() =>
              startTransition(async () => {
                setKeuze(f);
                await zetFrequentie(id, f);
              })
            }
            className={`min-h-11 flex-1 rounded-xl px-1 text-sm font-bold ${keuze === f ? "bg-accent text-on-accent" : "text-muted"}`}
          >
            {FREQUENTIES[f].naam}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
