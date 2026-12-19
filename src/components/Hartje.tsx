"use client";
import { startTransition, useOptimistic } from "react";
import { zetFavoriet } from "@/lib/gerechten/acties";

type Props = { id: string; naam: string; favoriet: boolean; className?: string };

/** Hartje om een gerecht favoriet te maken, voor het hele gezin. */
export function Hartje({ id, naam, favoriet, className = "" }: Props) {
  const [aan, zetAan] = useOptimistic(favoriet);
  return (
    <button
      type="button"
      aria-pressed={aan}
      aria-label={`Favoriet: ${naam}`}
      onClick={() =>
        startTransition(async () => {
          zetAan(!aan);
          await zetFavoriet(id, !aan);
        })
      }
      className={`grid size-11 place-items-center rounded-full ${aan ? "text-accent" : "text-ink"} ${className}`}
      style={{ background: "var(--glas)" }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill={aan ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 20.5C5 15.8 3 12.4 3 9a4.8 4.8 0 0 1 9-2.3A4.8 4.8 0 0 1 21 9c0 3.4-2 6.8-9 11.5z" />
      </svg>
    </button>
  );
}
