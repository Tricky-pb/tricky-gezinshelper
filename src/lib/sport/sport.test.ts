import { describe, expect, it } from "vitest";
import { gedaan, weekGehaald, weekTekst, type SportLid, type SportLog } from "./sport";

const lid = (id: string, doel: number): SportLid => ({ id, naam: id.toUpperCase(), kleur: 0, doel, magDoel: true });
const log = (lidId: string, n: number): SportLog[] => Array.from({ length: n }, (_, i) => ({ lidId, sportId: `s${i}`, datum: "2026-12-14" }));

describe("weekdoel", () => {
  it("telt per gezinslid", () => {
    expect([gedaan([...log("a", 2), ...log("b", 1)], "a"), gedaan([], "a")]).toEqual([2, 0]);
  });

  it("is gehaald als iedereen met een doel het haalt; doel 0 telt niet mee", () => {
    const leden = [lid("a", 2), lid("b", 1), lid("c", 0)];
    expect(weekGehaald(leden, [...log("a", 3), ...log("b", 1)])).toBe(true);
    expect(weekGehaald(leden, log("a", 3))).toBe(false);
    expect(weekGehaald([lid("c", 0)], log("c", 3))).toBeNull();
  });

  it("zegt wie nog moet sporten", () => {
    expect(weekTekst([lid("a", 3), lid("b", 1)], log("a", 1))).toBe("Nog te sporten deze week: A 2×, B 1×.");
    expect(weekTekst([lid("a", 1)], log("a", 1))).toBe("Iedereen haalde zijn weekdoel!");
    expect(weekTekst([lid("a", 0)], [])).toContain("weekdoel in");
  });
});
