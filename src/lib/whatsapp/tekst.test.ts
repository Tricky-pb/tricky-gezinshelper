import { agendaDagen } from "@/lib/planning/agenda";
import { takenInWeek } from "@/lib/planning/taken";
import { bouwLijst } from "@/lib/winkellijst/lijst";
import { describe, expect, it } from "vitest";
import { kop, agendaTekst, gewonnenTekst, menuTekst, takenTekst, vandaagTekst, winkellijstTekst, uitnodigingTekst, waLink } from "./tekst";

describe("WhatsApp-teksten", () => {
  it("heeft de vaste kop met scheidingslijn", () => {
    expect(kop("🛒 Winkellijst · 15 – 21 december")).toBe(
      "❤️ *TRICKY GEZINSHELPER* ❤️\n_🛒 Winkellijst · 15 – 21 december_\n━━━━━━━━━━━━━━━━",
    );
  });

  it("maakt het bericht van vandaag, en laat lege delen weg", () => {
    const leden = [{ id: "a", naam: "An" }];
    const leeg = agendaDagen("2026-12-19", [], [], null, "2026-12-19")[0];
    const dag = agendaDagen(
      "2026-12-19",
      [{ id: "1", titel: "Zwemles", datum: "2026-12-19", van: "16:30", tot: "17:15", wie: ["a"], klaar: false }],
      [{ id: "2", titel: "Ramen wassen", dag: 5, weekStart: "2026-12-14", wie: [], herhalend: false, klaarWeek: "2026-12-14" }],
      null,
      "2026-12-19",
    )[0];
    expect(vandaagTekst(dag, { soort: "vis", naam: "Zalm", glutenvrijAangepast: true }, leden).split("\n").slice(1)).toEqual([
      "_☀️ Vandaag · zaterdag 19 december_",
      "━━━━━━━━━━━━━━━━",
      "",
      "🐟 *Eten*",
      "> Zalm _(glutenvrij)_",
      "",
      "⏰ *Gepland*",
      "> 16:30 – 17:15 Zwemles · An",
      "",
      "📌 *Taken*",
      "> Ramen wassen ✅",
      "",
      "💜 _Fijne dag!_ 💜",
    ]);
    expect(vandaagTekst(leeg, null, leden)).not.toContain("*Taken*");
    expect(vandaagTekst(leeg, null, leden)).not.toContain("*Sport*");
  });

  it("zet geplande sport in het bericht, samen per sport en met een vinkje voor wie klaar is", () => {
    const leden = [{ id: "a", naam: "An" }, { id: "b", naam: "Bo" }, { id: "c", naam: "Cas" }];
    const s = (lidId: string, klaar: boolean) => ({ lidId, sportId: "d", datum: "2026-12-19", naam: "Dansen", klaar });
    const leeg = agendaDagen("2026-12-19", [], [], null, "2026-12-19")[0];
    expect(vandaagTekst(leeg, null, leden, [s("a", false), s("b", true), s("c", false)])).toContain("\n\n🏃 *Sport*\n> Dansen · An, Cas\n> Dansen · Bo ✅\n\n💜");
  });

  it("zet de streak in het bericht zodra de week gehaald is", () => {
    const leeg = agendaDagen("2026-12-19", [], [], null, "2026-12-19")[0];
    const beloning = { id: "b", emoji: "🍣", naam: "Sushi-avond", weken: 5 };
    const tekst = (dezeWeek: boolean, gewonnen: typeof beloning | null = null) => vandaagTekst(leeg, null, [], [], { beloning, gewonnen, goed: 2, dezeWeek });
    expect(tekst(true)).toContain("\n\n🔥 *Sportstreak*\n> Iedereen haalde zijn weekdoel!\n> 2 van 5 weken voor 🍣 Sushi-avond\n\n💜");
    expect(tekst(false)).not.toContain("Sportstreak");
    expect(tekst(true, beloning)).toContain("\n> 🍣 Sushi-avond is vrijgespeeld! 🎉\n");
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

  describe("planning", () => {
    const leden = [{ id: "a", naam: "An" }, { id: "b", naam: "Bram" }];
    const taak = { id: "t", titel: "Vuilnis", dag: 1, weekStart: "2026-12-14", wie: ["b"], herhalend: false, klaarWeek: null };
    const activiteit = { id: "x", titel: "Tandarts", datum: "2026-12-15", van: "16:30", tot: "17:15", wie: ["a", "b"], klaar: false };

    it("maakt de weekplanning met activiteiten en taken", () => {
      const t = agendaTekst(agendaDagen("2026-12-15", [activiteit], [taak], null, "2026-12-15"), leden, "2026-12-15");
      expect(t.split("\n").slice(0, 9)).toEqual([
        "❤️ *TRICKY GEZINSHELPER* ❤️",
        "_🗓️ Weekplanning · 15 – 21 december_",
        "━━━━━━━━━━━━━━━━",
        "",
        "🗓️ *Dinsdag 15 · vandaag*",
        "> 🕒 16:30 – 17:15 Tandarts · An, Bram",
        "> 📌 Vuilnis · Bram",
        "",
        "🗓️ *Woensdag 16*",
      ]);
      expect(t.endsWith("_niets gepland_\n\n💜 _Fijne week samen!_ 💜")).toBe(true);
    });

    it("zet sport en eten in de weekplanning", () => {
      const sport = [{ lidId: "a", sportId: "s", datum: "2026-12-15", naam: "Dansen", klaar: false }, { lidId: "b", sportId: "s", datum: "2026-12-15", naam: "Dansen", klaar: true }];
      const eten = [{ datum: "2026-12-15", id: "z", soort: "vis" as const, naam: "Zalm", emoji: "🐟", foto: null, minuten: 30, glutenvrijAangepast: true }];
      const t = agendaTekst(agendaDagen("2026-12-15", [], [taak], null, "2026-12-15", sport, eten), leden, "2026-12-15");
      expect(t).toContain("*Dinsdag 15 · vandaag*\n> 📌 Vuilnis · Bram\n> 🏃 Dansen · An\n> ✅ Dansen · Bram\n> 🐟 Zalm _(glutenvrij)_\n");
    });

    it("maakt de taken van de week", () => {
      const oud = { ...taak, titel: "Oude klus", weekStart: "2026-12-07", wie: [] };
      const lijst = takenInWeek([{ ...taak, klaarWeek: "2026-12-14" }, oud], "2026-12-14", "2026-12-14");
      expect(takenTekst(lijst, leden, "2026-12-14", "2026-12-19")).toBe(
        [
          "❤️ *TRICKY GEZINSHELPER* ❤️",
          "_✅ Taken · 14 – 20 december_",
          "━━━━━━━━━━━━━━━━",
          "",
          "🗓️ *Nog van vorige week*",
          "> 📌 Oude klus",
          "",
          "🗓️ *Dinsdag 15*",
          "> ✅ Vuilnis · Bram",
          "",
          "💜 _Samen is het zo gedaan!_ 💜",
        ].join("\n"),
      );
      expect(takenTekst([], leden, "2026-12-14", "2026-12-19")).toContain("_Geen taken gepland._");
    });
  });

  it("viert een gewonnen beloning", () => {
    expect(gewonnenTekst({ emoji: "🍣", naam: "Sushi-avond" })).toBe(
      "❤️ *TRICKY GEZINSHELPER* ❤️\n_🔥 Sportstreak_\n━━━━━━━━━━━━━━━━\n\n🎉 *🍣 Sushi-avond is vrijgespeeld!* 🎉\n\n_Tijd om dat te vieren._",
    );
  });

  it("codeert de tekst voor wa.me", () => {
    expect(waLink("a b\n&")).toBe("https://wa.me/?text=a%20b%0A%26");
  });
});
