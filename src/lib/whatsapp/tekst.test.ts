import { describe, expect, it } from "vitest";
import { kop, uitnodigingTekst, waLink } from "./tekst";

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

  it("codeert de tekst voor wa.me", () => {
    expect(waLink("a b\n&")).toBe("https://wa.me/?text=a%20b%0A%26");
  });
});
