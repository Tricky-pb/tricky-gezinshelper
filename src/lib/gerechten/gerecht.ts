// Gerechten: soorten, types en zoeken. Pure functies, ook bruikbaar in de browser.
import type { Tables } from "@/lib/supabase/database.types";

export const SOORTEN = {
  vis: { naam: "Vis", emoji: "🐟" },
  veg: { naam: "Vegetarisch", emoji: "🥗" },
  kip: { naam: "Kip", emoji: "🍗" },
  vlees: { naam: "Vlees", emoji: "🥩" },
  friet: { naam: "Vrijdag", emoji: "🍟" },
} as const;

export type Soort = keyof typeof SOORTEN;
export const SOORT_LIJST = Object.keys(SOORTEN) as Soort[];

export function isSoort(x: unknown): x is Soort {
  return typeof x === "string" && Object.hasOwn(SOORTEN, x);
}

/** Hoe vaak een gerecht mag terugkomen, met het gewicht in het weekmenu. */
export const FREQUENTIES = {
  "2w": { naam: "Elke 2 weken", gewicht: 6 },
  m: { naam: "Maandelijks", gewicht: 3 },
  s: { naam: "Sporadisch", gewicht: 1 },
} as const;

export type Frequentie = keyof typeof FREQUENTIES;

export function isFrequentie(x: unknown): x is Frequentie {
  return typeof x === "string" && Object.hasOwn(FREQUENTIES, x);
}

type Rij = Tables<"gerechten">;
export type Gerecht = Pick<
  Rij,
  "id" | "naam" | "emoji" | "bereidingstijd_min" | "glutenvrij" | "glutenvrij_alternatief" | "ingredienten" | "stappen" | "bron"
> & {
  soort: Soort;
  /** Zelf toegevoegd door dit gezin. */
  eigen: boolean;
  /** Standaardgerecht waarvan dit gezin een eigen versie heeft. */
  aangepast: boolean;
  /** Adres van de foto, of null: dan tonen we de emoji. */
  foto: string | null;
  favoriet: boolean;
  frequentie: Frequentie;
  /** Verwijderd door dit gezin. Staat het al op het menu, dan is het recept nog te lezen. */
  verborgen: boolean;
  /** Tijdstip van de laatste wijziging. */
  gewijzigd: string;
};

/** Mag dit gerecht op tafel als het gezin glutenvrij eet? */
export function kanGlutenvrij(g: Pick<Gerecht, "glutenvrij" | "glutenvrij_alternatief">): boolean {
  return g.glutenvrij || !!g.glutenvrij_alternatief;
}

/** Kleine letters zonder accenten, zodat "creme" ook "crème" vindt. */
export function plat(tekst: string): string {
  return tekst.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export type Filter = { zoek?: string; soort?: Soort | null; favoriet?: boolean; glutenvrij?: boolean };
export type Treffer<G> = { gerecht: G; /** Het ingrediënt met de zoekterm, als de naam hem niet bevat. */ bevat: string | null };

/** Filtert op soort, favoriet en glutenvrij, en zoekt op naam of ingrediënt. */
export function filterGerechten<
  G extends Pick<Gerecht, "naam" | "soort" | "favoriet" | "glutenvrij" | "glutenvrij_alternatief" | "ingredienten">,
>(gerechten: G[], filter: Filter): Treffer<G>[] {
  const q = plat(filter.zoek ?? "");
  const uit: Treffer<G>[] = [];
  for (const gerecht of gerechten) {
    if (filter.glutenvrij && !kanGlutenvrij(gerecht)) continue;
    if (filter.favoriet && !gerecht.favoriet) continue;
    if (filter.soort && gerecht.soort !== filter.soort) continue;
    let bevat: string | null = null;
    if (q && !plat(gerecht.naam).includes(q)) {
      bevat = gerecht.ingredienten.find((i) => plat(i).includes(q)) ?? null;
      if (!bevat) continue;
    }
    uit.push({ gerecht, bevat });
  }
  return uit;
}
