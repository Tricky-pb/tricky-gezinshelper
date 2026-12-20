// WhatsApp-teksten volgens docs/APP.md: kop, scheidingslijn, en delen via wa.me.
import { uurTekst, type AgendaDag } from "@/lib/planning/agenda";
import type { TaakInWeek } from "@/lib/planning/taken";
import { AFDELINGEN, itemTekst, perAfdeling, type LijstItem } from "@/lib/winkellijst/lijst";
import { dagLang, dagnaam, periode, plusDagen } from "@/lib/datum";
import type { Soort } from "@/lib/gerechten/gerecht";
import type { SportOpDag } from "@/lib/sport/sport";
import type { Streak } from "@/lib/sport/streak";

export const SCHEIDING = "━━━━━━━━━━━━━━━━";

export function kop(titel: string): string {
  return `❤️ *TRICKY GEZINSHELPER* ❤️\n_${titel}_\n${SCHEIDING}`;
}

/** Link die WhatsApp opent met de tekst klaar om te versturen. */
export function waLink(tekst: string): string {
  return `https://wa.me/?text=${encodeURIComponent(tekst)}`;
}

/** Uitnodiging om bij het gezin te komen. */
export function uitnodigingTekst(gezinsnaam: string, url: string): string {
  return [
    kop(`💌 Uitnodiging · ${gezinsnaam}`),
    "",
    `Kom erbij in de Gezinshelper van *${gezinsnaam}*: samen het weekmenu, de winkellijst, de taken en de agenda.`,
    "",
    `👉 ${url}`,
    "",
    "_Tik op de link en log in met je e-mailadres. Geen wachtwoord nodig._",
  ].join("\n");
}

/** Wat nog te kopen is, per afdeling. Wat in huis is, gaat niet mee. */
export function winkellijstTekst(items: LijstItem[], van: string, tot: string): string {
  const groepen = perAfdeling(items).map(({ afdeling, items: lijst }) =>
    ["", `${AFDELINGEN[afdeling].emoji} *${AFDELINGEN[afdeling].naam}*`, ...lijst.map((i) => `> ${itemTekst(i)}`)].join("\n"),
  );
  return [
    kop(`🛒 Winkellijst · ${periode(van, tot)}`),
    ...(groepen.length ? groepen : ["", "_Alles is al in huis._"]),
    "",
    "💜 _Fijne boodschappen!_ 💜",
  ].join("\n");
}

const SOORT_EMOJI: Record<Soort, string> = { vis: "🐟", veg: "🥦", kip: "🍗", vlees: "🥩", friet: "🍟" };

/** De beloning van de sportstreak is gewonnen. */
export function gewonnenTekst(beloning: { emoji: string; naam: string }): string {
  return [kop("🔥 Sportstreak"), "", `🎉 *${beloning.emoji} ${beloning.naam} is vrijgespeeld!* 🎉`, "", "_Tijd om dat te vieren._"].join("\n");
}

const namenVan = (wie: string[], leden: { id: string; naam: string }[]) => {
  const namen = leden.filter((l) => wie.includes(l.id)).map((l) => l.naam);
  return namen.length ? ` · ${namen.join(", ")}` : "";
};
const dagMetNr = (datum: string) => {
  const naam = dagnaam(datum);
  return `${naam[0].toUpperCase()}${naam.slice(1)} ${Number(datum.slice(8))}`;
};

type StreakStand = Pick<Streak, "gewonnen" | "beloning" | "goed" | "dezeWeek">;
export type EtenVandaag = { soort: Soort; naam: string; glutenvrijAangepast: boolean };

/** Eén regel per sport, met wie samen gaat; wie al klaar is, staat apart met een vinkje. */
function sportRegels(sport: SportOpDag[], leden: { id: string; naam: string }[]): { tekst: string; klaar: boolean }[] {
  const groepen = new Map<string, SportOpDag[]>();
  for (const s of sport) groepen.set(`${s.sportId}${s.klaar}`, [...(groepen.get(`${s.sportId}${s.klaar}`) ?? []), s]);
  return [...groepen.values()].map((g) => ({ tekst: `${g[0].naam}${namenVan(g.map((s) => s.lidId), leden)}`, klaar: g[0].klaar }));
}

/** Alleen als er iets te vieren is: de week is al gehaald, of de beloning is vrijgespeeld. */
function streakRegels({ gewonnen, beloning, goed, dezeWeek }: StreakStand): string[] {
  if (gewonnen) return [`${gewonnen.emoji} ${gewonnen.naam} is vrijgespeeld! 🎉`];
  return dezeWeek && beloning ? ["Iedereen haalde zijn weekdoel!", `${goed} van ${beloning.weken} weken voor ${beloning.emoji} ${beloning.naam}`] : [];
}

/** Eten, agenda, geplande sport, taken en de streak van één dag. */
export function vandaagTekst(dag: AgendaDag, eten: EtenVandaag | null, leden: { id: string; naam: string }[], sport: SportOpDag[] = [], streak: StreakStand | null = null): string {
  const vink = (klaar: boolean) => (klaar ? " ✅" : "");
  const blok = (titel: string, regels: string[]) => (regels.length ? ["", titel, ...regels.map((r) => `> ${r}`)] : []);
  return [
    kop(`☀️ Vandaag · ${dagLang(dag.datum)}`),
    ...(eten ? blok(`${SOORT_EMOJI[eten.soort]} *Eten*`, [`${eten.naam}${eten.glutenvrijAangepast ? " _(glutenvrij)_" : ""}`]) : []),
    ...blok("⏰ *Gepland*", dag.activiteiten.map((a) => `${a.van ? `${uurTekst(a)} ` : ""}${a.titel}${namenVan(a.wie, leden)}${vink(a.klaar)}`)),
    ...blok("🏃 *Sport*", sportRegels(sport, leden).map((r) => `${r.tekst}${vink(r.klaar)}`)),
    ...blok("📌 *Taken*", dag.taken.map((t) => `${t.titel}${namenVan(t.wie, leden)}${vink(t.klaar)}`)),
    ...blok("🔥 *Sportstreak*", streak ? streakRegels(streak) : []),
    "",
    "💜 _Fijne dag!_ 💜",
  ].join("\n");
}

/** Activiteiten, taken, sport en eten van zeven dagen. */
export function agendaTekst(dagen: AgendaDag[], leden: { id: string; naam: string }[], vandaag: string): string {
  const blokken = dagen.map((d) => {
    const regels = [
      ...d.activiteiten.map((a) => `> ${a.klaar ? "✅" : "🕒"} ${a.van ? `${uurTekst(a)} ` : ""}${a.titel}${namenVan(a.wie, leden)}`),
      ...d.taken.map((t) => `> ${t.klaar ? "✅" : "📌"} ${t.titel}${namenVan(t.wie, leden)}`),
      ...sportRegels(d.sport, leden).map((r) => `> ${r.klaar ? "✅" : "🏃"} ${r.tekst}`),
      ...(d.eten ? [`> ${SOORT_EMOJI[d.eten.soort]} ${d.eten.naam}${d.eten.glutenvrijAangepast ? " _(glutenvrij)_" : ""}`] : []),
    ];
    return ["", `🗓️ *${dagMetNr(d.datum)}${d.datum === vandaag ? " · vandaag" : ""}*`, ...(regels.length ? regels : ["_niets gepland_"])].join("\n");
  });
  return [kop(`🗓️ Weekplanning · ${periode(dagen[0].datum, dagen[dagen.length - 1].datum)}`), ...blokken, "", "💜 _Fijne week samen!_ 💜"].join("\n");
}

/** De taken van één week, per dag; dagen zonder taken vallen weg. */
export function takenTekst(taken: TaakInWeek[], leden: { id: string; naam: string }[], week: string, vandaag: string): string {
  const groepen = new Map<string, string[]>();
  for (const t of taken) {
    const titel = t.teLaat ? "Nog van vorige week" : `${dagMetNr(t.datum)}${t.datum === vandaag ? " · vandaag" : ""}`;
    groepen.set(titel, [...(groepen.get(titel) ?? []), `> ${t.klaar ? "✅" : "📌"} ${t.titel}${namenVan(t.wie, leden)}`]);
  }
  const blokken = [...groepen].map(([titel, regels]) => ["", `🗓️ *${titel}*`, ...regels].join("\n"));
  return [
    kop(`✅ Taken · ${periode(week, plusDagen(week, 6))}`),
    ...(blokken.length ? blokken : ["", "_Geen taken gepland._"]),
    "",
    "💜 _Samen is het zo gedaan!_ 💜",
  ].join("\n");
}

type MenuRegel = { datum: string; soort: Soort; naam: string | null; glutenvrijAangepast: boolean };

/** Het weekmenu, met de eerste dag als vandaag. */
export function menuTekst(dagen: MenuRegel[]): string {
  const regels = dagen.map((d, i) => {
    const naam = dagnaam(d.datum);
    const dag = `${naam[0].toUpperCase()}${naam.slice(1)} ${Number(d.datum.slice(8))}`;
    return [
      "",
      `${SOORT_EMOJI[d.soort]} *${dag}${i === 0 ? " · vandaag" : ""}*`,
      `> ${d.naam ?? "nog te kiezen"}${d.naam && d.glutenvrijAangepast ? " _(glutenvrij)_" : ""}`,
    ].join("\n");
  });
  return [kop(`🍽️ Weekmenu · ${periode(dagen[0].datum, dagen[dagen.length - 1].datum)}`), ...regels, "", "💜 _Smakelijk!_ 💜"].join("\n");
}
