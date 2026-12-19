import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { afdelingVan, bouwLijst, itemTekst, perAfdeling, type Afdeling } from "./lijst";

const dag = (datum: string, id: string, ingredienten: string[], extra: Partial<Parameters<typeof bouwLijst>[0][number]> = {}) => ({
  datum,
  gerecht: { id, naam: `Gerecht ${id}`, ingredienten, glutenvrij_alternatief: "Andere pasta" },
  opWinkellijst: true,
  aangepast: false,
  ...extra,
});

describe("afdelingen", () => {
  const verwacht: Record<Afdeling, string[]> = {
    groenten: ["2 stronken prei", "1 ui", "2 rode uien", "1 bosje lente-uitjes", "1 kropsla", "320 g slamix", "200 g slaharten", "knoflook", "400 g spaghettigroenten", "425 g halve krieltjes met look en peterselie", "1 el citroensap"],
    vlees_vis: ["4 zalmfilets", "8 sneetjes beenham", "150 g garnalensalade", "1 hoevekip", "4 pepersteaks", "ca. 20 Ikea-balletjes", "400 g gemengde vis", "4 roggenvleugels", "1 lamsbout"],
    zuivel: ["1 ei", "1 eidooier", "6 eieren", "200 ml room", "boter, peper, zout", "8 sneetjes raclettekaas", "150 g geraspte gruyère", "Crème"],
    overig: ["1 blokje kippenbouillon", "1 groentebouillonblokje", "1 blik kokosmelk", "70 g tomatenpuree", "paprikapoeder", "500 g spaghetti", "zout", "rodewijnazijn", "500 g pepersaus", "1 blik kikkererwten", "preiselsaus of ketchup", "400 g cappelletti met prosciutto en kaas", "Wc-papier"],
  };
  for (const [afdeling, teksten] of Object.entries(verwacht)) {
    it(afdeling, () => {
      for (const t of teksten) expect(afdelingVan(t), t).toBe(afdeling);
    });
  }

  it("houdt vlees, vis en verse groenten uit de standaardgerechten buiten overig", () => {
    const seed = readFileSync("supabase/seed.sql", "utf8");
    const overig = [...seed.matchAll(/'((?:[^']|'')*)'(?=[^[]*\]::text\[\], array)/g)].map((m) => m[1]).filter((t) => afdelingVan(t) === "overig");
    expect(overig.length).toBeGreaterThan(30);
    expect(overig.filter((t) => /steak|filet|kip(?!penbouillon)|\bvis\b|\bsla\b|\bprei|wortel/.test(t))).toEqual([]);
  });
});

describe("winkellijst", () => {
  it("voegt gelijke ingrediënten samen en telt ze", () => {
    const lijst = bouwLijst([dag("2026-12-21", "a", ["2 uien", "zout"]), dag("2026-12-22", "b", ["2 Uien", "zout", "zout"])], [], []);
    expect(lijst.map(itemTekst)).toEqual(["2 uien (2×)", "zout"]);
    expect(lijst[0].voor).toEqual(["Gerecht a", "Gerecht b"]);
    expect(lijst[0].bronnen).toHaveLength(2);
  });

  it("splitst wat al in huis is van wat nog nodig is", () => {
    const dagen = [dag("2026-12-21", "a", ["2 uien"]), dag("2026-12-22", "b", ["2 uien"])];
    const lijst = bouwLijst(dagen, [{ datum: "2026-12-21", sleutel: "a:2 uien" }], []);
    expect(lijst.map((i) => [i.inHuis, itemTekst(i), i.voor])).toEqual([
      [true, "2 uien", ["Gerecht a"]],
      [false, "2 uien", ["Gerecht b"]],
    ]);
  });

  it("laat dagen weg die niet op de lijst staan, lege dagen en kraanwater", () => {
    const lijst = bouwLijst(
      [
        dag("2026-12-21", "a", ["rijst", "3 dl water", "1 bosje waterkers"]),
        dag("2026-12-22", "b", ["kaas"], { opWinkellijst: false }),
        dag("2026-12-23", "c", [], { gerecht: null }),
      ],
      [],
      [],
    );
    expect(lijst.map((i) => i.tekst)).toEqual(["rijst", "1 bosje waterkers"]);
  });

  it("zet de glutenvrije aanpassing erbij, en eigen items in hun afdeling", () => {
    const lijst = bouwLijst([dag("2026-12-21", "a", ["500 g spaghetti"], { aangepast: true })], [], [
      { id: "x", tekst: "Bananen en appels", inHuis: false },
      { id: "y", tekst: "Melk", inHuis: true },
    ]);
    expect(perAfdeling(lijst).map((g) => [g.afdeling, g.items.map((i) => i.tekst)])).toEqual([
      ["groenten", ["Bananen en appels"]],
      ["overig", ["500 g spaghetti", "Glutenvrij: Andere pasta"]],
    ]);
  });
});
