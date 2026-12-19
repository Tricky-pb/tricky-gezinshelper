import { describe, expect, it } from "vitest";
import { agendaDagen, uurTekst, type Activiteit } from "./agenda";
import type { Taak } from "./taken";

const NU = "2026-12-19"; // zaterdag
const act = (a: Partial<Activiteit>): Activiteit => ({ id: "a", titel: "Tandarts", datum: NU, van: null, tot: null, wie: [], klaar: false, ...a });
const taak = (t: Partial<Taak>): Taak => ({ id: "t", titel: "Vuilnis", dag: 0, weekStart: null, wie: [], herhalend: true, klaarWeek: null, ...t });

describe("agenda", () => {
  it("toont zeven dagen en sorteert op uur, hele dag eerst", () => {
    const dagen = agendaDagen(NU, [act({ titel: "B", van: "18:00" }), act({ titel: "A", van: "09:30" }), act({ titel: "Feest" })], [], null, NU);
    expect(dagen.map((d) => d.datum).at(-1)).toBe("2026-12-25");
    expect(dagen[0].activiteiten.map((a) => a.titel)).toEqual(["Feest", "A", "B"]);
  });

  it("zet een herhalende taak over de weekgrens op de juiste dag, en open voor volgende week", () => {
    const dagen = agendaDagen(NU, [], [taak({ klaarWeek: "2026-12-14" }), taak({ id: "u", dag: 5, klaarWeek: "2026-12-14" })], null, NU);
    expect(dagen.map((d) => d.status)).toEqual(["klaar", "leeg", "open", "leeg", "leeg", "leeg", "leeg"]);
  });

  it("laat herhalende taken weg in voorbije weken, maar eenmalige niet", () => {
    const taken = [taak({ dag: 5 }), taak({ id: "e", dag: 5, herhalend: false, weekStart: "2026-12-07", klaarWeek: "2026-12-07" })];
    expect(agendaDagen("2026-12-12", [], taken, null, NU)[0].taken.map((t) => t.id)).toEqual(["e"]);
  });

  it("geeft de stip: leeg, open of klaar, ook met het filter", () => {
    const lijst = [act({ klaar: true, wie: ["x"] }), act({ wie: ["y"] })];
    const stip = (lid: string | null) => agendaDagen(NU, lijst, [], lid, NU)[0].status;
    expect([stip(null), stip("x"), stip("y"), stip("z")]).toEqual(["open", "klaar", "open", "leeg"]);
  });

  it("zet sport en eten erbij; eten alleen zonder filter en zonder stip", () => {
    const sport = { lidId: "x", sportId: "s", datum: NU, naam: "Judo", klaar: true };
    const eten = { datum: NU, id: "z", soort: "vis" as const, naam: "Zalm", emoji: "🐟", foto: null, minuten: 30, glutenvrijAangepast: false };
    const dag = (lid: string | null, s = [sport]) => agendaDagen(NU, [], [], lid, NU, s, [eten])[0];
    expect([dag(null).sport.length, dag(null).eten?.naam, dag(null).status]).toEqual([1, "Zalm", "klaar"]);
    expect([dag("x").sport.length, dag("x").eten]).toEqual([1, null]);
    expect([dag("y").sport.length, dag("y").status, dag(null, []).status]).toEqual([0, "leeg", "leeg"]);
    expect(dag(null, [sport, { ...sport, lidId: "y", klaar: false }]).status).toBe("open");
  });

  it("schrijft het uur", () => {
    expect([uurTekst({ van: "16:30", tot: "17:15" }), uurTekst({ van: "16:30", tot: null }), uurTekst({ van: null, tot: null })]).toEqual(["16:30 – 17:15", "16:30", "hele dag"]);
  });
});
