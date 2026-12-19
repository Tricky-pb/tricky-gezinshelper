import type { ReactNode } from "react";
import Image from "next/image";

export type Soort = "vis" | "veg" | "kip" | "vlees" | "friet";

type Props = {
  soort: Soort;
  titel: string;
  /** Klein label linksboven, bv. "Ma 15". */
  label?: string;
  /** Pad van de foto; zonder foto komt de emoji op het bord. */
  foto?: string;
  emoji?: string;
  /** De grote tegel van vandaag, over twee kolommen. */
  groot?: boolean;
  /** Extra inhoud onder het label, bv. een badge of de bereidingstijd. */
  children?: ReactNode;
};

/** Gerechttegel in de kleur van de soort, met het gerecht als bord rechtsboven. */
export function Tile({ soort, titel, label, foto, emoji = "🍽️", groot = false, children }: Props) {
  const bord = groot ? 108 : 62;
  return (
    <article
      className={`relative flex flex-col justify-between gap-3 rounded-[22px] p-3 ${
        groot ? "col-span-2 min-h-[150px] outline-3 outline-offset-2 outline-accent" : "min-h-[132px]"
      }`}
      style={{
        background: `linear-gradient(160deg, var(--tegel-${soort}-a), var(--tegel-${soort}-b))`,
        color: `var(--tegel-${soort}-tekst)`,
      }}
    >
      <span
        aria-hidden="true"
        className={`absolute grid place-items-center overflow-hidden rounded-full border-4 border-bg ${
          groot ? "right-2 top-2 text-5xl" : "-right-1.5 -top-1.5 text-3xl"
        }`}
        style={{ width: bord, height: bord, background: "var(--glas)", boxShadow: "0 3px 8px rgba(0,0,0,.22)" }}
      >
        {foto ? <Image src={foto} alt="" width={bord} height={bord} className="size-full object-cover" /> : emoji}
      </span>
      <div className="flex min-h-7 flex-col items-start gap-2">
        {label && (
          <span className="rounded-full px-2.5 py-1 text-xs font-extrabold text-ink" style={{ background: "var(--glas)" }}>
            {label}
          </span>
        )}
        {children}
      </div>
      <h3 className={groot ? "max-w-[58%] text-xl font-extrabold leading-tight" : "text-sm font-bold leading-tight"}>
        {titel}
      </h3>
    </article>
  );
}
