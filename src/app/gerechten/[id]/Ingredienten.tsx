"use client";
import { useState } from "react";

/** Ingrediënten om af te vinken tijdens het koken. Wordt niet bewaard. */
export function Ingredienten({ lijst }: { lijst: string[] }) {
  const [klaar, setKlaar] = useState<ReadonlySet<number>>(new Set());
  const wissel = (i: number) =>
    setKlaar((oud) => {
      const nieuw = new Set(oud);
      if (!nieuw.delete(i)) nieuw.add(i);
      return nieuw;
    });
  return (
    <ul className="mt-1">
      {lijst.map((tekst, i) => (
        <li key={i} className="border-b border-line last:border-0">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
            <input type="checkbox" checked={klaar.has(i)} onChange={() => wissel(i)} className="size-5 shrink-0 accent-(--accent)" />
            <span className={klaar.has(i) ? "text-muted line-through" : ""}>{tekst}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
