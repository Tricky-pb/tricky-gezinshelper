// De vijf knoppen van de onderbalk, in de volgorde van docs/APP.md.
export const NAV_ITEMS = [
  { href: "/vandaag", naam: "Vandaag", label: "Vandaag" },
  { href: "/menu", naam: "Menu", label: "Weekmenu" },
  { href: "/taken", naam: "Taken", label: "Taken" }, // fase 4
  { href: "/agenda", naam: "Agenda", label: "Agenda" }, // fase 4
  { href: "/sport", naam: "Sport", label: "Sport" }, // fase 5
] as const;

export type NavHref = (typeof NAV_ITEMS)[number]["href"];

/** Schermen die al bestaan. Voeg een scherm hier toe zodra het klaar is; de andere knoppen blijven verborgen. */
export const KLAAR: readonly NavHref[] = ["/vandaag", "/menu", "/taken", "/agenda", "/sport"];
