// De agenda: activiteiten, taken, sport en eten per dag (docs/APP.md). Pure functies, met tests.
import { plusDagen } from "@/lib/datum";
import type { Soort } from "@/lib/gerechten/gerecht";
import type { SportOpDag } from "@/lib/sport/sport";
import { isVoor, maandagVan, takenInWeek, type Taak, type TaakInWeek } from "./taken";

export type Activiteit = {
  id: string;
  titel: string;
  datum: string;
  /** "uu:mm", of null voor de hele dag. */
  van: string | null;
  tot: string | null;
  wie: string[];
  klaar: boolean;
};

/** Het gerecht uit het weekmenu. */
export type EtenOpDag = { datum: string; id: string; soort: Soort; naam: string; emoji: string; foto: string | null; minuten: number | null; glutenvrijAangepast: boolean };

export type AgendaDag = { datum: string; activiteiten: Activiteit[]; taken: TaakInWeek[]; sport: SportOpDag[]; eten: EtenOpDag | null; status: "leeg" | "open" | "klaar" };

/**
 * De zeven dagen vanaf `start`, met wat er die dag te doen is. Eerst de hele dag, dan op uur.
 * Het eten is van iedereen en valt weg met een filter; het telt niet mee voor de stip.
 */
export function agendaDagen(start: string, activiteiten: Activiteit[], taken: Taak[], lid: string | null, nu: string, sport: SportOpDag[] = [], eten: EtenOpDag[] = []): AgendaDag[] {
  const dezeWeek = maandagVan(nu);
  return Array.from({ length: 7 }, (_, i) => {
    const datum = plusDagen(start, i);
    const a = activiteiten
      .filter((x) => x.datum === datum && isVoor(x.wie, lid))
      .sort((x, y) => (x.van ?? "").localeCompare(y.van ?? "") || x.titel.localeCompare(y.titel, "nl"));
    const week = maandagVan(datum);
    // Van een herhalende taak bewaren we alleen de laatste keer; in voorbije weken laten we ze weg.
    const t = takenInWeek(taken, week, dezeWeek).filter((x) => x.datum === datum && isVoor(x.wie, lid) && !(x.herhalend && week < dezeWeek));
    const s = sport.filter((x) => x.datum === datum && isVoor([x.lidId], lid));
    const alles = [...a, ...t, ...s];
    return { datum, activiteiten: a, taken: t, sport: s, eten: (lid === null && eten.find((x) => x.datum === datum)) || null, status: !alles.length ? "leeg" : alles.every((x) => x.klaar) ? "klaar" : "open" };
  });
}

/** "16:30 – 17:15", "16:30" of "hele dag". */
export function uurTekst({ van, tot }: Pick<Activiteit, "van" | "tot">): string {
  return van ? (tot ? `${van} – ${tot}` : van) : "hele dag";
}
