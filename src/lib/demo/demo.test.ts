import { describe, expect, it } from "vitest";
import { leesDemo, nieuwUitDemo, type Bestaand } from "./demo";

const ZATERDAG = "2026-12-19";
const freqStandaard = { z: "2w", k: "m", v: "s" };
const ruw = {
  freq: { ...freqStandaard, s: "s", c1: "2w" },
  fav: { k: 1 },
  custom: [
    { id: "c1", n: " Lasagne ", c: "vlees", e: '<img src="data:image/jpeg;base64,AAAA">', gf: false, ing: ["pasta", ""], st: ["Bak"], alt: "glutenvrije bladen", t: 50 },
    { id: "c2", n: "Zalm met prei en room", c: "vis", ing: [], st: [] },
    { id: "c3", n: "Fout", c: "taart" },
  ],
  tasks: [
    { n: "Ramen wassen", st: "doing", day: "1", rep: false, kind: "taak", who: [1, 9] },
    { n: "Vuilnis", st: "done", day: "", rep: true, kind: "taak", who: [0] },
    { n: "Klaar", st: "done", day: "2", rep: false, kind: "taak" },
    { n: "Fietsen", st: "todo", day: "2", kind: "sport" },
  ],
  acts: [
    { n: "Zwemles", day: 5, f: "16:30", t: "17:15", who: [0] },
    { n: "Muziek", day: 2, f: "", t: "18:00" },
    { n: "Zonder dag", day: "" },
  ],
  names: ["An", "Dirk"],
  presets: ["Gras maaien", "gras maaien", "Hout"],
  sp: ["Judo"],
  sk: { rw: [{ e: "🍣", n: "Sushi-avond", w: 5 }, { e: "⭐", n: "Pretpark", w: 99 }] },
};
const leeg: Bestaand = {
  leden: [{ id: "lid-an", naam: "an" }],
  gerechten: ["z", "k", "v", "s"].map((id) => ({ id, naam: id === "z" ? "Zalm met prei en room" : id })),
  gekozen: [], taken: [], activiteiten: [], sjablonen: ["Hout"], sporten: [], beloningen: ["Sushi-avond"],
};
const demo = () => leesDemo(JSON.stringify(ruw))!;

describe("leesDemo", () => {
  it("weigert wat niet van de demo komt", () => {
    for (const x of ["", "null", "[]", "{}", "{kapot", '{"a":1}']) expect(leesDemo(x)).toBeNull();
    expect(leesDemo(JSON.stringify(JSON.stringify(ruw)))).not.toBeNull();
  });

  it("neemt alleen hartjes en frequenties mee die afwijken van de beginwaarde", () => {
    expect(demo().voorkeuren).toEqual([
      { id: "k", favoriet: true, frequentie: "m" },
      { id: "s", favoriet: false, frequentie: "s" },
      { id: "c1", favoriet: false, frequentie: "2w" },
    ]);
  });
});

describe("nieuwUitDemo", () => {
  it("houdt alleen wat nieuw is en zet dagen op de eerstvolgende keer", () => {
    const n = nieuwUitDemo(demo(), leeg, ZATERDAG);
    expect(n.gerechten.map((g) => g.naam)).toEqual(["Lasagne"]);
    expect(n.gerechten[0]).toMatchObject({ ingredienten: ["pasta"], bereidingstijd_min: 50, glutenvrij_alternatief: "glutenvrije bladen" });
    expect(n.taken).toEqual([
      { titel: "Ramen wassen", dag: 1, week_start: "2026-12-21", herhalend: false, wie: [] },
      { titel: "Vuilnis", dag: 5, week_start: null, herhalend: true, wie: ["lid-an"] },
    ]);
    expect(n.activiteiten).toEqual([
      { titel: "Zwemles", datum: ZATERDAG, van: "16:30", tot: "17:15", wie: ["lid-an"] },
      { titel: "Muziek", datum: "2026-12-23", van: null, tot: null, wie: [] },
    ]);
    expect(n.sjablonen).toEqual(["Gras maaien"]);
    expect(n.sporten).toEqual(["Judo"]);
    expect(n.beloningen).toEqual([{ naam: "Pretpark", emoji: "⭐", weken: 5 }]);
    expect(n.onbekend).toEqual(["Dirk"]);
  });

  it("voegt een tweede keer niets toe, ook een dag later", () => {
    const n = nieuwUitDemo(demo(), leeg, ZATERDAG);
    const daarna: Bestaand = {
      ...leeg,
      gerechten: [...leeg.gerechten, { id: "uuid", naam: "Lasagne" }],
      gekozen: ["k", "s", "uuid"],
      taken: n.taken,
      activiteiten: n.activiteiten.map((a) => ({ ...a, van: a.van && `${a.van}:00` })),
      sjablonen: ["Hout", ...n.sjablonen],
      sporten: n.sporten,
      beloningen: ["Sushi-avond", "Pretpark"],
    };
    const { onbekend, ...rest } = nieuwUitDemo(demo(), daarna, "2026-12-20");
    expect(Object.values(rest).flat()).toEqual([]);
    expect(onbekend).toEqual([]);
  });

  it("laat een eigen keuze in de app staan", () => {
    expect(nieuwUitDemo(demo(), { ...leeg, gekozen: ["k"] }, ZATERDAG).voorkeuren.map((v) => v.id)).toEqual(["s", "c1"]);
  });
});
