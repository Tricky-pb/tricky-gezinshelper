import { describe, expect, it } from "vitest";
import { streakTekst } from "./streak";

const beloning = { id: "b", emoji: "🍣", naam: "Sushi-avond", weken: 5 };
const WEEK = "2026-12-14";

describe("streak", () => {
  it("zegt hoe ver de beloning nog is", () => {
    const tekst = (goed: number, laatsteWeek = "2026-12-07") => streakTekst({ beloning, goed, laatsteWeek }, WEEK);
    expect([tekst(0), tekst(3), tekst(4)]).toEqual(["Nog 5 goede weken.", "Nog 2 goede weken.", "Nog maar 1 goede week!"]);
    expect(tekst(0, WEEK)).toBe("Vanaf maandag tellen de weken mee.");
    expect(streakTekst({ beloning: null, goed: 0, laatsteWeek: WEEK }, WEEK)).toContain("Kies een beloning");
  });
});
