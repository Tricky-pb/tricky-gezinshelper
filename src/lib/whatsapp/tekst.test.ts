import { describe, expect, it } from "vitest";
import { kop, menuTekst, uitnodigingTekst, waLink } from "./tekst";

describe("WhatsApp-teksten", () => {
  it("heeft de vaste kop met scheidingslijn", () => {
    expect(kop("🛒 Winkellijst · 15 – 21 december")).toBe(
      "❤️ *TRICKY GEZINSHELPER* ❤️\n_🛒 Winkellijst · 15 – 21 december_\n━━━━━━━━━━━━━━━━",
    );
  });

  it("maakt de uitnodiging met de link", () => {
    const t = uitnodigingTekst("Gezin Bleys", "https://tricky-gezinshelper.vercel.app/join/ABCDEFGH23");
    expect(t.split("\n")).toEqual([
      "❤️ *TRICKY GEZINSHELPER* ❤️",
      "_💌 Uitnodiging · Gezin Bleys_",
      "━━━━━━━━━━━━━━━━",
      "",
      "Kom erbij in de Gezinshelper van *Gezin Bleys*: samen het weekmenu, de winkellijst, de taken en de agenda.",
      "",
      "👉 https://tricky-gezinshelper.vercel.app/join/ABCDEFGH23",
      "",
      "_Tik op de link en log in met je e-mailadres. Geen wachtwoord nodig._",
    ]);
  });

  it("maakt het weekmenu, met vandaag, glutenvrij en een lege dag", () => {
    const t = menuTekst([
      { datum: "2026-12-30", soort: "vis", naam: "Zalm met prei en room", glutenvrijAangepast: false },
      { datum: "2026-12-31", soort: "veg", naam: "Pasta pesto met courgette", glutenvrijAangepast: true },
      { datum: "2027-01-01", soort: "friet", naam: null, glutenvrijAangepast: false },
    ]);
    expect(t).toBe(
      [
        "❤️ *TRICKY GEZINSHELPER* ❤️",
        "_🍽️ Weekmenu · 30 december – 1 januari_",
        "━━━━━━━━━━━━━━━━",
        "",
        "🐟 *Woensdag 30 · vandaag*",
        "> Zalm met prei en room",
        "",
        "🥦 *Donderdag 31*",
        "> Pasta pesto met courgette _(glutenvrij)_",
        "",
        "🍟 *Vrijdag 1*",
        "> nog te kiezen",
        "",
        "💜 _Smakelijk!_ 💜",
      ].join("\n"),
    );
  });

  it("codeert de tekst voor wa.me", () => {
    expect(waLink("a b\n&")).toBe("https://wa.me/?text=a%20b%0A%26");
  });
});
