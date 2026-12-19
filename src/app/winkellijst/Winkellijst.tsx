"use client";
import { Card } from "@/components/Card";
import { AFDELINGEN, itemTekst, perAfdeling, type LijstItem } from "@/lib/winkellijst/lijst";

export function Winkellijst({ items }: { items: LijstItem[] }) {
  return (
    <>
      {perAfdeling(items).map(({ afdeling, items: rij }) => (
        <Card key={afdeling}>
          <h2 className="text-lg font-extrabold">
            {AFDELINGEN[afdeling].emoji} {AFDELINGEN[afdeling].naam}
          </h2>
          <ul className="mt-1">
            {rij.map((i) => (
              <li key={i.id} className="border-b border-line py-2 last:border-0">
                <span className="block font-bold">{itemTekst(i)}</span>
                <span className="block text-sm text-muted">{i.voor.join(", ")}</span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </>
  );
}
