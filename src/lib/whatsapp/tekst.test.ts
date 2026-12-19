import { bouwLijst } from "@/lib/winkellijst/lijst";
import { describe, expect, it } from "vitest";
import { kop, menuTekst, winkellijstTekst, uitnodigingTekst, waLink } from "./tekst";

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

  it("maakt de winkellijst per afdeling, zonder wat in huis is", () => {
    const dag = { datum: "2026-12-15", gerecht: { id: "a", naam: "A", ingredienten: ["4 zalmfilets", "2 stronken prei", "4 tomaten", "zout"], glutenvrij_alternatief: null }, opWinkellijst: true, aangepast: false };
    const lijst = bouwLijst([dag], [{ datum: "2026-12-15", sleutel: "a:zout" }], []);
    expect(winkellijstTekst(lijst, "2026-12-15", "2026-12-21")).toBe(
      [
        "❤️ *TRICKY GEZINSHELPER* ❤️",
        "_🛒 Winkellijst · 15 – 21 december_",
        "━━━━━━━━━━━━━━━━",
        "",
        "🥦 *Groenten en fruit*",
        "> 2 stronken prei",
        "> 4 tomaten",
        "",
        "🥩 *Vlees en vis*",
        "> 4 zalmfilets",
        "",
        "💜 _Fijne boodschappen!_ 💜",
      ].join("\n"),
    );
    expect(winkellijstTekst([], "2026-12-15", "2026-12-21")).toContain("\n\n_Alles is al in huis._\n\n");
  });

  it("codeert de tekst voor wa.me", () => {
    expect(waLink("a b\n&")).toBe("https://wa.me/?text=a%20b%0A%26");
  });
});
