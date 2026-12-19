import type { ReactNode } from "react";
import { AvatarStapel } from "./Avatar";

type Lid = { id: string; naam: string; kleur: number };
type Props = {
  titel: string;
  /** Kleine tekst onder de titel, bv. het uur. */
  onder?: ReactNode;
  /** Beeldje vóór de titel, bv. van de sport. */
  icoon?: ReactNode;
  klaar: boolean;
  leden: Lid[];
  wie: string[];
  onVink?: (klaar: boolean) => void;
  onOpen?: () => void;
  /** Extra knop rechts. */
  actie?: ReactNode;
};

/** Een taak of activiteit in de kleur van wie ze doet: open = licht, klaar = vol. Tik op de tekst om aan te passen. */
export function PlanRij({ titel, onder, icoon, klaar, leden, wie, onVink, onOpen, actie }: Props) {
  const doeners = leden.filter((l) => wie.includes(l.id));
  const kleur = doeners[0] ? doeners[0].kleur % 4 : null;
  const Tekst = onOpen ? "button" : "div";
  const stijl =
    kleur === null
      ? { background: "var(--card)", color: "var(--ink)" }
      : klaar
        ? { background: `var(--lid-${kleur}-fel)`, color: "#14201a" }
        : { background: `var(--lid-${kleur})`, color: `var(--lid-${kleur}-tekst)` };
  return (
    <li className={`flex items-center gap-1 rounded-2xl border pr-2 ${kleur === null ? "border-line" : "border-transparent"}`} style={stijl}>
      <label className={`grid size-12 shrink-0 place-items-center ${onVink ? "cursor-pointer" : "opacity-40"}`}>
        <input type="checkbox" aria-label={`${titel} klaar`} checked={klaar} disabled={!onVink} onChange={(e) => onVink?.(e.target.checked)} className="size-6 accent-(--accent)" />
      </label>
      <Tekst {...(onOpen ? { type: "button" as const, onClick: onOpen } : {})} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 py-1.5 text-left">
        {icoon}
        <span className="min-w-0 flex-1">
          <span className={`block font-bold [overflow-wrap:anywhere] ${klaar ? "line-through" : ""}`}>{titel}</span>
          {onder && <span className="block text-sm opacity-90">{onder}</span>}
        </span>
        {doeners.length > 0 && <AvatarStapel leden={doeners} />}
      </Tekst>
      {actie}
    </li>
  );
}
