import { describe, expect, it } from "vitest";
import { streakMetWeek, streakTekst, type Streak } from "./streak";

const beloning = { id: "b", emoji: "🍣", naam: "Sushi-avond", weken: 5 };
const WEEK = "2026-12-14";
const VORIGE = "2026-12-07";
const streak = (s: Partial<Streak> = {}): Streak => ({ beloning, gewonnen: null, goed: 1, gemist: 1, maxGemist: 2, reeks: [true, false], beste: 1, laatsteWeek: VORIGE, startWeek: null, dezeWeek: false, bericht: "Oud", ...s });

describe("streak", () => {
  it("zegt hoe ver de beloning nog is", () => {
    const tekst = (s: Partial<Streak>) => streakTekst(streak(s), WEEK);
    expect([tekst({ goed: 0 }), tekst({ goed: 3 }), tekst({ goed: 4 })]).toEqual(["Nog 5 goede weken.", "Nog 2 goede weken.", "Nog maar 1 goede week!"]);
    expect(tekst({ goed: 2, dezeWeek: true })).toBe("Deze week telt al mee! Nog 3 goede weken.");
    expect(tekst({ goed: 0, laatsteWeek: WEEK, startWeek: WEEK })).toBe("Nog 5 goede weken.");
    expect(tekst({ goed: 0, laatsteWeek: WEEK })).toContain("Vanaf maandag");
    expect(tekst({ beloning: null })).toContain("Kies een beloning");
  });

  it("telt de lopende week mee zodra ze gehaald is", () => {
    expect(streakMetWeek(streak(), true, WEEK)).toMatchObject({ goed: 2, gemist: 1, reeks: [true, false, true], beste: 2, bericht: null, gewonnen: null, dezeWeek: true });
    expect(streakMetWeek(streak(), false, WEEK)).toEqual(streak());
    expect(streakMetWeek(streak(), null, WEEK)).toEqual(streak());
  });

  it("speelt de beloning meteen vrij", () => {
    expect(streakMetWeek(streak({ goed: 4 }), true, WEEK)).toMatchObject({ goed: 5, gewonnen: beloning });
  });

  it("telt een week nooit twee keer, en niet als de streak stilstaat", () => {
    for (const s of [streak({ laatsteWeek: WEEK }), streak({ gewonnen: beloning }), streak({ beloning: null })]) expect(streakMetWeek(s, true, WEEK)).toEqual(s);
  });

  it("telt de startweek mee als ze gehaald is", () => {
    expect(streakMetWeek(streak({ goed: 0, reeks: [], laatsteWeek: WEEK, startWeek: WEEK }), true, WEEK)).toMatchObject({ goed: 1, reeks: [true] });
  });
});
