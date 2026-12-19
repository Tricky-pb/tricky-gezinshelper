// De agenda: activiteiten en taken per dag (docs/APP.md). Pure functies, met tests.
import { plusDagen } from "@/lib/datum";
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

export type AgendaDag = { datum: string; activiteiten: Activiteit[]; taken: TaakInWeek[]; status: "leeg" | "open" | "klaar" };

/** De zeven dagen vanaf `start`, met wat er die dag te doen is. Eerst de hele dag, dan op uur. */
export function agendaDagen(start: string, activiteiten: Activiteit[], taken: Taak[], lid: string | null, nu: string): AgendaDag[] {
  const dezeWeek = maandagVan(nu);
  return Array.from({ length: 7 }, (_, i) => {
    const datum = plusDagen(start, i);
    const a = activiteiten
      .filter((x) => x.datum === datum && isVoor(x.wie, lid))
      .sort((x, y) => (x.van ?? "").localeCompare(y.van ?? "") || x.titel.localeCompare(y.titel, "nl"));
    const week = maandagVan(datum);
    // Van een herhalende taak bewaren we alleen de laatste keer; in voorbije weken laten we ze weg.
    const t = takenInWeek(taken, week, dezeWeek).filter((x) => x.datum === datum && isVoor(x.wie, lid) && !(x.herhalend && week < dezeWeek));
    const alles = [...a, ...t];
    return { datum, activiteiten: a, taken: t, status: !alles.length ? "leeg" : alles.every((x) => x.klaar) ? "klaar" : "open" };
  });
}

/** "16:30 – 17:15", "16:30" of "hele dag". */
export function uurTekst({ van, tot }: Pick<Activiteit, "van" | "tot">): string {
  return van ? (tot ? `${van} – ${tot}` : van) : "hele dag";
}
