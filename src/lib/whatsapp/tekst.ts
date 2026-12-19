// WhatsApp-teksten volgens docs/APP.md: kop, scheidingslijn, en delen via wa.me.
import { AFDELINGEN, itemTekst, perAfdeling, type LijstItem } from "@/lib/winkellijst/lijst";
import { dagnaam, periode } from "@/lib/datum";
import type { Soort } from "@/lib/gerechten/gerecht";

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
