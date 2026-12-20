import { describe, expect, it } from "vitest";
import { plusDagen, VRIJDAG, weekdag } from "@/lib/datum";
import type { Soort } from "@/lib/gerechten/gerecht";
import { kiesGerecht, leesAantallen, maakVoorstel, STANDAARD_AANTALLEN, uitlegAantallen, uitlegVoorstel, VOORKEUZES, VRIJE_DAGEN, type Kandidaat, type MenuDag } from "./menu";

/** Vaste reeks "willekeurige" getallen, zodat een test altijd hetzelfde doet. */
function zaad(n: number) {
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const g = (id: string, soort: Soort, extra: Partial<Kandidaat> = {}): Kandidaat => ({
  id, soort, glutenvrij: true, glutenvrij_alternatief: null, frequentie: "m", verborgen: false, ...extra,
});
const SOORTEN: Soort[] = ["vis", "veg", "kip", "vlees", "friet"];
const BOEK = SOORTEN.flatMap((s) => Array.from({ length: 6 }, (_, i) => g(`${s}${i}`, s)));
const WOENSDAG = "2026-12-23";
const week = (start: string) => Array.from({ length: 7 }, (_, i) => plusDagen(start, i));
const basis = { datums: week(WOENSDAG), behoud: new Map(), gerechten: BOEK, aantallen: STANDAARD_AANTALLEN, glutenvrij: false };
const tel = (menu: { soort: Soort }[]) => Object.fromEntries(SOORTEN.map((s) => [s, menu.filter((d) => d.soort === s).length]));
const herhaalt = (menu: MenuDag[]) => menu.some((d, i) => i > 0 && d.soort === menu[i - 1].soort);

describe("weekmenu", () => {
  it("kiest nooit een verwijderd gerecht", () => {
    const opties = { glutenvrij: false, random: () => 0.99 };
    expect(kiesGerecht([g("a", "vis"), g("b", "vis", { verborgen: true })], "vis", opties)?.id).toBe("a");
    expect(kiesGerecht([g("b", "vis", { verborgen: true })], "vis", opties)).toBeNull();
  });

  it("volgt de aantallen, met friet op vrijdag, geen herhaling en geen dubbel gerecht", () => {
    for (let z = 0; z < 200; z++) {
      const start = plusDagen(WOENSDAG, z % 7);
      const menu = maakVoorstel({ ...basis, datums: week(start), random: zaad(z) });
      expect(menu.map((d) => d.datum)).toEqual(week(start));
      expect(tel(menu)).toEqual({ ...STANDAARD_AANTALLEN, friet: 1 });
      expect(menu.find((d) => d.soort === "friet")!.datum).toSatisfy((d: string) => weekdag(d) === VRIJDAG);
      expect(herhaalt(menu)).toBe(false);
      expect(new Set(menu.map((d) => d.gerecht_id)).size).toBe(7);
    }
  });

  it("laat dagen staan en telt ze mee", () => {
    const [d0, d1] = basis.datums;
    const behoud = new Map([
      [d0, { soort: "vis" as Soort, gerecht_id: "vis0" }],
      [d1, { soort: "kip" as Soort, gerecht_id: "kip0" }],
    ]);
    for (let z = 0; z < 100; z++) {
      const menu = maakVoorstel({ ...basis, behoud, random: zaad(z) });
      expect(menu.map((d) => d.datum)).toEqual(basis.datums.slice(2));
      expect(tel(menu)).toEqual({ vis: 1, veg: 2, kip: 0, vlees: 1, friet: 1 });
      expect(menu.map((d) => d.gerecht_id)).not.toContain("vis0");
    }
  });

  it("zet geen zelfde soort naast een dag die blijft staan, als het kan", () => {
    const behoud = new Map([[basis.datums[4], { soort: "vis" as Soort, gerecht_id: "vis0" }]]);
    for (let z = 0; z < 100; z++) {
      const menu = maakVoorstel({ ...basis, behoud, random: zaad(z) });
      for (const buur of [3, 5]) expect(menu.find((d) => d.datum === basis.datums[buur])!.soort).not.toBe("vis");
    }
  });

  it("vult alleen een ontbrekende dag aan", () => {
    const vol = maakVoorstel({ ...basis, random: zaad(1) });
    const nieuw = maakVoorstel({
      ...basis,
      datums: week(plusDagen(WOENSDAG, 1)),
      behoud: new Map(vol.slice(1).map((d) => [d.datum, d])),
      random: zaad(2),
    });
    expect(nieuw).toHaveLength(1);
    expect(nieuw[0].datum).toBe(plusDagen(WOENSDAG, 7));
    expect(nieuw[0].soort).toBe(vol[0].soort);
  });

  it("kan overweg met te veel, te weinig of geen soorten", () => {
    const maak = (aantallen: typeof STANDAARD_AANTALLEN) => maakVoorstel({ ...basis, aantallen, random: zaad(3) });
    expect(maak({ vis: 6, veg: 6, kip: 6, vlees: 6 })).toHaveLength(7);
    expect(tel(maak({ vis: 1, veg: 0, kip: 0, vlees: 0 }))).toMatchObject({ vis: 6, friet: 1 });
    expect(tel(maak({ vis: 0, veg: 0, kip: 0, vlees: 0 }))).toMatchObject({ veg: 6, friet: 1 });
  });

  it("laat een dag leeg als er geen gerecht meer is", () => {
    const menu = maakVoorstel({ ...basis, gerechten: [g("vis0", "vis")], random: zaad(4) });
    expect(menu.filter((d) => d.gerecht_id)).toHaveLength(1);
  });

  it("houdt rekening met glutenvrij en duidt de aanpassing aan", () => {
    const gerechten = SOORTEN.flatMap((s) => [
      ...Array.from({ length: 3 }, (_, i) => g(`${s}-niet${i}`, s, { glutenvrij: false })),
      ...Array.from({ length: 3 }, (_, i) => g(`${s}-alt${i}`, s, { glutenvrij: false, glutenvrij_alternatief: "anders" })),
    ]);
    const aan = maakVoorstel({ ...basis, gerechten, glutenvrij: true, random: zaad(5) });
    expect(aan.every((d) => d.gerecht_id!.includes("-alt") && d.glutenvrij_aangepast)).toBe(true);
    const uit = maakVoorstel({ ...basis, gerechten, random: zaad(5) });
    expect(uit.some((d) => d.glutenvrij_aangepast)).toBe(false);
    expect(maakVoorstel({ ...basis, glutenvrij: true, random: zaad(6) }).some((d) => d.glutenvrij_aangepast)).toBe(false);
  });

  it("kiest gewogen: 6, 3 en 1", () => {
    const lijst = [g("a", "vis", { frequentie: "2w" }), g("b", "vis"), g("c", "vis", { frequentie: "s" })];
    const random = zaad(7);
    const keer: Record<string, number> = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 1000; i++) keer[kiesGerecht(lijst, "vis", { glutenvrij: false, random })!.id]++;
    expect(Math.abs(keer.a - 600)).toBeLessThan(60);
    expect(Math.abs(keer.b - 300)).toBeLessThan(60);
    expect(Math.abs(keer.c - 100)).toBeLessThan(40);
  });

  it("slaat gebruikte gerechten over en geeft null zonder kandidaat", () => {
    const opties = { glutenvrij: false, random: () => 0.999999 };
    expect(kiesGerecht([g("a", "vis"), g("b", "vis")], "vis", { ...opties, gebruikt: new Set(["b"]) })!.id).toBe("a");
    expect(kiesGerecht([g("a", "vis")], "kip", opties)).toBeNull();
  });

  it("schrijft de uitleg bij de knoppen", () => {
    const dag = (vast: boolean, gerecht: unknown = {}) => ({ vast, gerecht });
    const vijf = Array.from({ length: 5 }, () => dag(false));
    expect(uitlegVoorstel([...vijf, dag(false), dag(false)])).toBe("vervangt alle 7");
    expect(uitlegVoorstel([...vijf, dag(true), dag(true)])).toBe("5 nieuwe, 2 blijven staan");
    expect(uitlegVoorstel([...vijf, dag(false), dag(true)])).toBe("6 nieuwe, 1 blijft staan");
    expect(uitlegVoorstel([...vijf, dag(false), dag(true, null)])).toBe("vervangt alle 7");
    for (const { aantallen: a } of VOORKEUZES) expect(a.vis + a.veg + a.kip + a.vlees).toBe(VRIJE_DAGEN);
    expect(uitlegAantallen(STANDAARD_AANTALLEN)).toContain("Samen 6 dagen");
    expect(uitlegAantallen({ vis: 2, veg: 2, kip: 1, vlees: 0 })).toContain("vult 1 dag zelf aan");
    expect(uitlegAantallen({ vis: 3, veg: 3, kip: 1, vlees: 1 })).toContain("vallen er 2 weg");
  });

  it("leest de aantallen veilig uit de database", () => {
    expect(leesAantallen({ vis: 3, veg: 1, kip: 1, vlees: 1 })).toEqual({ vis: 3, veg: 1, kip: 1, vlees: 1 });
    expect(leesAantallen({ vis: -1, veg: "2", kip: 99 })).toEqual({ vis: 0, veg: 0, kip: 0, vlees: 0 });
    expect(leesAantallen(null)).toEqual({ vis: 0, veg: 0, kip: 0, vlees: 0 });
  });
});
