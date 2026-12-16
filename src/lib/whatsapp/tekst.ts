// WhatsApp-teksten volgens docs/APP.md: kop, scheidingslijn, en delen via wa.me.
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
