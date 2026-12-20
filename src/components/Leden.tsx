"use client";
// Gezinsleden kiezen: één als filter, of meer voor "wie doet het".
import { Avatar } from "./Avatar";

type Lid = { id: string; naam: string; kleur: number };

const ring = (aan: boolean) =>
  `grid size-12 shrink-0 place-items-center rounded-full border-[3px] ${aan ? "border-accent" : "border-transparent opacity-60"}`;

/** Filter per persoon; null = iedereen. */
export function LedenFilter({ leden, gekozen, onKies }: { leden: Lid[]; gekozen: string | null; onKies: (id: string | null) => void }) {
  const namen = leden.map((l) => l.naam);
  return (
    <div role="group" aria-label="Toon voor" className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        aria-pressed={gekozen === null}
        onClick={() => onKies(null)}
        className={`min-h-11 rounded-full border px-4 text-sm font-bold ${gekozen === null ? "border-accent bg-accent text-on-accent" : "border-line bg-card"}`}
      >
        Iedereen
      </button>
      {leden.map((l) => (
        <button key={l.id} type="button" aria-label={l.naam} aria-pressed={gekozen === l.id} onClick={() => onKies(gekozen === l.id ? null : l.id)} className={ring(gekozen === l.id)}>
          <Avatar naam={l.naam} kleur={l.kleur} alleNamen={namen} size={38} decoratief />
        </button>
      ))}
    </div>
  );
}

/** Een of meer gezinsleden aanduiden. */
export function WieKiezer({ leden, wie, onWijzig }: { leden: Lid[]; wie: string[]; onWijzig: (wie: string[]) => void }) {
  const namen = leden.map((l) => l.naam);
  return (
    <fieldset>
      <legend className="mb-1 font-bold">Wie?</legend>
      <div className="grid grid-cols-2 gap-2">
        {leden.map((l) => {
          const aan = wie.includes(l.id);
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={aan}
              onClick={() => onWijzig(aan ? wie.filter((id) => id !== l.id) : [...wie, l.id])}
              className={`flex min-h-12 min-w-0 items-center gap-2 rounded-full border-2 py-1 pl-1 pr-4 font-bold ${aan ? "border-accent" : "border-line text-muted"}`}
            >
              <Avatar naam={l.naam} kleur={l.kleur} alleNamen={namen} size={36} decoratief />
              <span className="truncate">{l.naam}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
