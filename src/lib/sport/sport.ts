// Weekdoelen en de streak (docs/APP.md). Pure functies, met tests. Het afsluiten van een week doet de database.

export type SportLid = { id: string; naam: string; kleur: number; doel: number; magDoel: boolean };
export type Sport = { id: string; naam: string };
export type SportLog = { lidId: string; sportId: string | null; datum: string };

export const MAX_DOEL = 14;

/** Hoe vaak iemand deze week gesport heeft. Elke sport op elke dag telt één keer. */
export function gedaan(logs: SportLog[], lidId: string): number {
  return logs.filter((l) => l.lidId === lidId).length;
}

/** Haalt het gezin deze week zijn doel? null = niemand heeft een doel, de week telt niet. */
export function weekGehaald(leden: SportLid[], logs: SportLog[]): boolean | null {
  const mee = leden.filter((l) => l.doel > 0);
  return mee.length ? mee.every((l) => gedaan(logs, l.id) >= l.doel) : null;
}

/** "Laurie 2×, Leni 1×": wie deze week nog moet sporten. */
export function nogTeDoen(leden: SportLid[], logs: SportLog[]): string {
  return leden
    .map((l) => ({ naam: l.naam, over: l.doel - gedaan(logs, l.id) }))
    .filter((l) => l.over > 0)
    .map((l) => `${l.naam} ${l.over}×`)
    .join(", ");
}

/** Zin onder de ringen. */
export function weekTekst(leden: SportLid[], logs: SportLog[]): string {
  const ok = weekGehaald(leden, logs);
  if (ok === null) return "Stel hieronder een weekdoel in om te starten.";
  return ok ? "Iedereen haalde zijn weekdoel!" : `Nog te sporten deze week: ${nogTeDoen(leden, logs)}.`;
}
