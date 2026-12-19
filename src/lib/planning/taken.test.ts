import { describe, expect, it } from "vitest";
import { isVoor, maandagVan, openVanEerder, takenInWeek, type Taak } from "./taken";

const DEZE = "2026-12-14";
const VOLGENDE = "2026-12-21";
const taak = (t: Partial<Taak>): Taak => ({ id: "x", titel: "Afwas", dag: 0, weekStart: DEZE, wie: [], herhalend: false, klaarWeek: null, ...t });
const inWeek = (t: Partial<Taak>, week = DEZE) => takenInWeek([taak(t)], week, DEZE)[0];

describe("taken per week", () => {
  it("vindt de maandag, ook op zondag en over nieuwjaar", () => {
    expect(maandagVan("2026-12-14")).toBe("2026-12-14");
    expect(maandagVan("2026-12-20")).toBe("2026-12-14");
    expect(maandagVan("2027-01-01")).toBe("2026-12-28");
  });

  it("zet een herhalende taak elke maandag opnieuw open", () => {
    const t = { herhalend: true, weekStart: null, dag: 2 };
    expect(inWeek({ ...t, klaarWeek: DEZE })).toMatchObject({ klaar: true, datum: "2026-12-16" });
    expect(inWeek({ ...t, klaarWeek: "2026-12-07" })).toMatchObject({ klaar: false });
    expect(inWeek({ ...t, klaarWeek: DEZE }, VOLGENDE)).toMatchObject({ klaar: false, datum: "2026-12-23" });
  });

  it("toont een eenmalige taak alleen in haar week", () => {
    expect(inWeek({})).toMatchObject({ klaar: false, teLaat: false });
    expect(inWeek({}, VOLGENDE)).toBeUndefined();
    expect(inWeek({ weekStart: VOLGENDE })).toBeUndefined();
  });

  it("houdt een open taak van vorige week bij tot ze klaar is", () => {
    const oud = { weekStart: "2026-12-07", dag: 4 };
    expect(inWeek(oud)).toMatchObject({ teLaat: true, klaar: false, datum: "2026-12-11" });
    expect(inWeek({ ...oud, klaarWeek: DEZE })).toMatchObject({ teLaat: true, klaar: true });
    expect(inWeek({ ...oud, klaarWeek: "2026-12-07" })).toBeUndefined();
    expect(inWeek(oud, VOLGENDE)).toBeUndefined();
  });

  it("sorteert op dag en titel, en filtert per persoon", () => {
    const lijst = takenInWeek([taak({ titel: "B", dag: 1 }), taak({ titel: "Z" }), taak({ titel: "A", dag: 1 })], DEZE, DEZE);
    expect(lijst.map((t) => t.titel)).toEqual(["Z", "A", "B"]);
    expect([isVoor(["a"], null), isVoor(["a"], "a"), isVoor(["a"], "b"), isVoor([], "b")]).toEqual([true, true, false, false]);
  });
});

describe("openVanEerder", () => {
  const t = (x: Partial<Taak>): Taak => ({ id: "x", titel: "x", dag: 0, weekStart: "2026-12-14", wie: [], herhalend: false, klaarWeek: null, ...x });
  it("telt open taken van voor vandaag, niet die van vandaag of later", () => {
    const taken = [t({}), t({ klaarWeek: "2026-12-14" }), t({ dag: 5 }), t({ dag: 6 }), t({ dag: 6, weekStart: "2026-12-07" })];
    expect(openVanEerder(taken, "2026-12-19")).toBe(2);
  });
});
