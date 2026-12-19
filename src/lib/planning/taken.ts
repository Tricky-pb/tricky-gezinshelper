// Taken per week (docs/APP.md). Pure functies, met tests.
import { plusDagen, weekdag } from "@/lib/datum";

export type Taak = {
  id: string;
  titel: string;
  /** 0 = maandag … 6 = zondag. */
  dag: number;
  /** Maandag van de week; null bij een herhalende taak. */
  weekStart: string | null;
  wie: string[];
  herhalend: boolean;
  klaarWeek: string | null;
};

/** Een taak zoals ze in één week op het scherm staat. */
export type TaakInWeek = Taak & {
  datum: string;
  klaar: boolean;
  /** Eenmalige taak van een vorige week die nog open stond. */
  teLaat: boolean;
};

export function maandagVan(datum: string): string {
  return plusDagen(datum, -weekdag(datum));
}

/**
 * De taken van de week die op `week` (een maandag) begint. Herhalende taken staan elke week opnieuw open.
 * In de huidige week staan ook eenmalige taken van vroeger die nog niet klaar zijn, zodat niets verdwijnt.
 */
export function takenInWeek(taken: Taak[], week: string, dezeWeek: string): TaakInWeek[] {
  return taken
    .flatMap((t): TaakInWeek[] => {
      if (t.herhalend) {
        return [{ ...t, datum: plusDagen(week, t.dag), klaar: t.klaarWeek !== null && t.klaarWeek >= week, teLaat: false }];
      }
      if (!t.weekStart) return [];
      const teLaat = week === dezeWeek && t.weekStart < week && (t.klaarWeek === null || t.klaarWeek >= week);
      if (t.weekStart !== week && !teLaat) return [];
      return [{ ...t, datum: plusDagen(t.weekStart, t.dag), klaar: t.klaarWeek !== null, teLaat }];
    })
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.titel.localeCompare(b.titel, "nl"));
}

/** Hoeveel taken van de voorbije dagen nog open staan, ook van vorige weken. */
export function openVanEerder(taken: Taak[], vandaag: string): number {
  const week = maandagVan(vandaag);
  return takenInWeek(taken, week, week).filter((t) => !t.klaar && t.datum < vandaag).length;
}

/** Filter op een gezinslid; null = iedereen. */
export function isVoor(wie: string[], lid: string | null): boolean {
  return lid === null || wie.includes(lid);
}
