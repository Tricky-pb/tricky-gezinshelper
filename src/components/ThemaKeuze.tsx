"use client";
import { useSyncExternalStore } from "react";
import { leesThema, THEMA_SLEUTEL, type Thema } from "@/lib/thema";

const KEUZES: { waarde: Thema; naam: string }[] = [
  { waarde: "systeem", naam: "Systeem" },
  { waarde: "light", naam: "Licht" },
  { waarde: "dark", naam: "Donker" },
];

const WIJZIGING = "thema-wijziging";

function abonneer(opnieuw: () => void) {
  window.addEventListener(WIJZIGING, opnieuw);
  return () => window.removeEventListener(WIJZIGING, opnieuw);
}

// <html data-theme> is de bron: het script in de layout zet het vóór de eerste weergave.
const huidig = () => leesThema(document.documentElement.getAttribute("data-theme"));

function kies(thema: Thema) {
  const html = document.documentElement;
  if (thema === "systeem") html.removeAttribute("data-theme");
  else html.setAttribute("data-theme", thema);
  try {
    if (thema === "systeem") localStorage.removeItem(THEMA_SLEUTEL);
    else localStorage.setItem(THEMA_SLEUTEL, thema);
  } catch {
    // Zonder opslag (privévenster) geldt de keuze tot je de pagina sluit.
  }
  window.dispatchEvent(new Event(WIJZIGING));
}

/** Licht, donker of het thema van het toestel. Wordt per toestel bewaard. */
export function ThemaKeuze() {
  const thema = useSyncExternalStore(abonneer, huidig, () => "systeem" as Thema);
  return (
    <div role="group" aria-label="Thema" className="flex gap-1 rounded-2xl border border-line bg-bg p-1">
      {KEUZES.map((k) => (
        <button
          key={k.waarde}
          type="button"
          aria-pressed={thema === k.waarde}
          onClick={() => kies(k.waarde)}
          className={`min-h-11 flex-1 rounded-xl text-sm font-bold ${
            thema === k.waarde ? "bg-accent text-on-accent" : "text-muted"
          }`}
        >
          {k.naam}
        </button>
      ))}
    </div>
  );
}
