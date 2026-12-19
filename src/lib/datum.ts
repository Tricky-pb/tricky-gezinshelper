// Belgische kalenderdagen als "jjjj-mm-dd". Rekenen gebeurt in UTC, zodat zomer- en wintertijd niets verschuift.

export const DAGEN = ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"] as const;
export const VRIJDAG = 4;

/** Vandaag in België, ook als de server in een andere tijdzone staat. */
export function vandaag(nu: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(nu);
}

const utc = (datum: string) => new Date(`${datum}T00:00:00Z`);

export function isDatum(x: unknown): x is string {
  return typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(utc(x).getTime()) && utc(x).toISOString().startsWith(x);
}

export function plusDagen(datum: string, aantal: number): string {
  const d = utc(datum);
  d.setUTCDate(d.getUTCDate() + aantal);
  return d.toISOString().slice(0, 10);
}

/** 0 = maandag … 6 = zondag. */
export function weekdag(datum: string): number {
  return (utc(datum).getUTCDay() + 6) % 7;
}

export function dagnaam(datum: string): string {
  return DAGEN[weekdag(datum)];
}

/** "zaterdag 19 december" */
export function dagLang(datum: string): string {
  return new Intl.DateTimeFormat("nl-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(utc(datum));
}

/** Groet volgens het uur in België. */
export function groet(nu: Date = new Date()): string {
  const uur = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", hourCycle: "h23" }).format(nu));
  return uur < 12 ? "Goedemorgen" : uur < 18 ? "Goedemiddag" : "Goedenavond";
}

/** Kort label op een tegel, bv. "Ma 15". */
export function dagKort(datum: string): string {
  const naam = dagnaam(datum);
  return `${naam[0].toUpperCase()}${naam[1]} ${utc(datum).getUTCDate()}`;
}

/** "15 – 21 december", of "29 december – 4 januari". */
export function periode(van: string, tot: string): string {
  const maand = (d: string) => new Intl.DateTimeFormat("nl-BE", { month: "long", timeZone: "UTC" }).format(utc(d));
  const dag = (d: string) => utc(d).getUTCDate();
  return maand(van) === maand(tot) ? `${dag(van)} – ${dag(tot)} ${maand(tot)}` : `${dag(van)} ${maand(van)} – ${dag(tot)} ${maand(tot)}`;
}
