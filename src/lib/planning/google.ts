// Link die Google Agenda opent met de activiteit al ingevuld (docs/APP.md).
import { plusDagen } from "@/lib/datum";
import type { Activiteit } from "./agenda";

const compact = (datum: string) => datum.replaceAll("-", "");

/** Een uur later, voor een activiteit zonder einduur. */
function plusUur(datum: string, uur: string): [string, string] {
  const u = Number(uur.slice(0, 2)) + 1;
  return u < 24 ? [datum, `${String(u).padStart(2, "0")}${uur.slice(2)}`] : [plusDagen(datum, 1), `00${uur.slice(2)}`];
}

export function googleLink(a: Pick<Activiteit, "titel" | "datum" | "van" | "tot">, namen: string[]): string {
  let dates = `${compact(a.datum)}/${compact(plusDagen(a.datum, 1))}`;
  if (a.van) {
    const [eindDag, eindUur] = a.tot ? [a.tot < a.van ? plusDagen(a.datum, 1) : a.datum, a.tot] : plusUur(a.datum, a.van);
    const stempel = (datum: string, uur: string) => `${compact(datum)}T${uur.replace(":", "")}00`;
    dates = `${stempel(a.datum, a.van)}/${stempel(eindDag, eindUur)}`;
  }
  const delen = { action: "TEMPLATE", text: a.titel, details: namen.join(", "), dates, ctz: "Europe/Brussels" };
  return `https://calendar.google.com/calendar/render?${Object.entries(delen)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&")}`;
}
