import { describe, expect, it } from "vitest";
import { ringRijen, dagBolletjes, gedaan, geplandOpDag, sportInPeriode, weekGehaald, weekTekst, type SportLid, type SportLog } from "./sport";

const lid = (id: string, doel: number): SportLid => ({ id, naam: id.toUpperCase(), kleur: 0, doel, magDoel: true, account: true });
const log = (lidId: string, n: number): SportLog[] => Array.from({ length: n }, (_, i) => ({ lidId, sportId: `s${i}`, datum: "2026-12-14" }));

describe("geplande sport", () => {
  const D = "2026-12-22";
  const sporten = [{ id: "s1", naam: "Judo" }, { id: "s2", naam: "Dansen" }];
  const leden = [{ id: "a" }, { id: "b" }];
  const planning = [
    { lidId: "b", sportId: "s2", datum: D },
    { lidId: "b", sportId: "s1", datum: D },
    { lidId: "a", sportId: "s1", datum: D },
    { lidId: "a", sportId: "weg", datum: D },
    { lidId: "a", sportId: "s1", datum: "2026-12-23" },
  ];
  const logs = [{ lidId: "a", sportId: "s1", datum: D }];

  it("staat in de volgorde van de sportlijst, en is klaar als ze gelogd is", () => {
    expect(geplandOpDag(planning, logs, sporten, leden, D).map((s) => [s.naam, s.lidId, s.klaar])).toEqual([["Judo", "a", true], ["Judo", "b", false], ["Dansen", "b", false]]);
  });

  it("geeft voor de agenda ook wat zonder planning gedaan is, zonder dubbels", () => {
    const meer = [...logs, { lidId: "b", sportId: "s2", datum: "2026-12-20" }, { lidId: "b", sportId: null, datum: "2026-12-20" }];
    const uit = sportInPeriode(planning, meer, sporten, leden, "2026-12-20", D);
    expect(uit.map((s) => [s.datum.slice(8), s.naam, s.lidId, s.klaar])).toEqual([["20", "Dansen", "b", true], ["22", "Judo", "a", true], ["22", "Judo", "b", false], ["22", "Dansen", "b", false]]);
  });

  it("verdeelt de ringen gelijk over de rijen, ouders eerst", () => {
    const rijen = (patroon: string) => ringRijen([...patroon].map((x, i) => ({ i, account: x === "o" }))).map((r) => r.map((l) => l.i));
    expect(rijen("ookk")).toEqual([[0, 1, 2, 3]]);
    expect(rijen("koko")).toEqual([[1, 3, 0, 2]]);
    const aantallen = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => rijen("o".repeat(n)).map((r) => r.length));
    expect(aantallen).toEqual([[1], [2], [3], [4], [3, 2], [3, 3], [4, 3], [4, 4], [3, 3, 3]]);
  });

  it("houdt rekening met een kleiner maximum", () => {
    expect(ringRijen([1, 2, 3, 4].map((i) => ({ i, account: true })), 3).map((r) => r.length)).toEqual([2, 2]);
  });

  it("geeft een bolletje per gezinslid", () => {
    expect(dagBolletjes(planning.filter((p) => p.sportId !== "weg"), logs, leden, D)).toEqual([
      { lid: { id: "a" }, gedaan: true, gepland: false },
      { lid: { id: "b" }, gedaan: false, gepland: true },
    ]);
    expect(dagBolletjes([], logs, leden, "2026-12-24")).toEqual([]);
  });

  it("telt niet mee voor het weekdoel tot ze gedaan is", () => {
    expect(gedaan(logs, "b")).toBe(0);
  });
});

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
