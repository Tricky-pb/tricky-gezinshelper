// Leest het formulier van een eigen gerecht en controleert het. Pure functie, met tests.
import { isSoort, SOORTEN, type Soort } from "./gerecht";

export type GerechtInvoer = {
  naam: string;
  soort: Soort;
  emoji: string;
  bereidingstijd_min: number | null;
  glutenvrij: boolean;
  glutenvrij_alternatief: string | null;
  ingredienten: string[];
  stappen: string[];
  /** Site waar het recept vandaan komt. */
  bron: string | null;
};

/** Eén element per lijn, zonder lege lijnen en zonder streepje of bolletje vooraan. */
export function lijnen(tekst: string): string[] {
  return tekst
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-–•*]\s+/, "").trim())
    .filter(Boolean);
}

export function leesGerechtForm(form: FormData): { invoer: GerechtInvoer } | { fout: string } {
  const tekst = (naam: string) => String(form.get(naam) ?? "").trim();

  const naam = tekst("naam");
  if (!naam) return { fout: "Geef het gerecht een naam." };
  if (naam.length > 120) return { fout: "De naam is te lang (hoogstens 120 tekens)." };

  const soort = tekst("soort");
  if (!isSoort(soort)) return { fout: "Kies een soort." };

  const tijd = tekst("tijd");
  const minuten = tijd ? Number(tijd) : null;
  if (minuten !== null && !(Number.isInteger(minuten) && minuten >= 1 && minuten <= 1440)) {
    return { fout: "De bereidingstijd is een aantal minuten, bv. 30." };
  }

  const ingredienten = lijnen(tekst("ingredienten"));
  // Geplakte stappen zijn vaak al genummerd ("1. Snij de ui"); wij nummeren zelf.
  const stappen = lijnen(tekst("stappen")).map((l) => l.replace(/^\d{1,2}[.)]\s+/, ""));
  if (ingredienten.length > 60 || stappen.length > 60) return { fout: "Hoogstens 60 ingrediënten en 60 stappen." };

  const alternatief = tekst("alternatief");
  if (alternatief.length > 300) return { fout: "Het glutenvrije alternatief is te lang (hoogstens 300 tekens)." };

  const glutenvrij = form.get("glutenvrij") === "on";
  return {
    invoer: {
      naam,
      soort,
      emoji: SOORTEN[soort].emoji,
      bereidingstijd_min: minuten,
      glutenvrij,
      glutenvrij_alternatief: glutenvrij ? null : alternatief || null,
      ingredienten,
      stappen,
      bron: tekst("bron").slice(0, 100) || null,
    },
  };
}
