// De vijf knoppen van de onderbalk, in de volgorde van docs/APP.md.
export const NAV_ITEMS = [
  { href: "/vandaag", naam: "Vandaag", label: "Vandaag" },
  { href: "/menu", naam: "Menu", label: "Weekmenu" },
  { href: "/taken", naam: "Taken", label: "Taken" },
  { href: "/agenda", naam: "Agenda", label: "Agenda" },
  { href: "/sport", naam: "Sport", label: "Sport" },
] as const;

export type NavHref = (typeof NAV_ITEMS)[number]["href"];

/** De knop die bij een pad hoort: "/menu/x" hoort bij Menu, "/menukaart" niet. */
export function actieveNav(pad: string): NavHref | null {
  return NAV_ITEMS.find((i) => pad === i.href || pad.startsWith(`${i.href}/`))?.href ?? null;
}
