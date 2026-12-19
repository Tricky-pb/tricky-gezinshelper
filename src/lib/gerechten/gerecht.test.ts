import { describe, expect, it } from "vitest";
import { filterGerechten, isFrequentie, isSoort, kanGlutenvrij, type Soort } from "./gerecht";

const g = (naam: string, soort: Soort, extra: Partial<{ ingredienten: string[]; favoriet: boolean; glutenvrij: boolean; glutenvrij_alternatief: string }> = {}) => ({
  naam,
  soort,
  ingredienten: [] as string[],
  favoriet: false,
  glutenvrij: false,
  glutenvrij_alternatief: null as string | null,
  ...extra,
});

const LIJST = [
  g("Zalm met prei", "vis", { ingredienten: ["4 zalmfilets", "2 stronken prei"], glutenvrij: true }),
  g("Spaghetti", "vlees", { ingredienten: ["400 g gehakt"], favoriet: true, glutenvrij_alternatief: "Andere pasta" }),
  g("Quiche", "vlees", { ingredienten: ["1 stronk prei", "Crème"] }),
];
const namen = (f: Parameters<typeof filterGerechten>[1]) => filterGerechten(LIJST, f).map((t) => t.gerecht.naam);

describe("gerechten zoeken", () => {
  it("toont alles zonder filter", () => {
    expect(namen({})).toHaveLength(3);
    expect(namen({ zoek: "  " })).toHaveLength(3);
  });

  it("zoekt op naam en op ingrediënt, en zegt welk ingrediënt", () => {
    expect(filterGerechten(LIJST, { zoek: "PREI" }).map((t) => [t.gerecht.naam, t.bevat])).toEqual([
      ["Zalm met prei", null],
      ["Quiche", "1 stronk prei"],
    ]);
    expect(namen({ zoek: "creme" })).toEqual(["Quiche"]);
    expect(namen({ zoek: "banaan" })).toEqual([]);
  });

  it("combineert soort, favoriet en glutenvrij", () => {
    expect(namen({ soort: "vlees" })).toEqual(["Spaghetti", "Quiche"]);
    expect(namen({ favoriet: true })).toEqual(["Spaghetti"]);
    expect(namen({ glutenvrij: true })).toEqual(["Zalm met prei", "Spaghetti"]);
    expect(namen({ glutenvrij: true, soort: "vlees", zoek: "prei" })).toEqual([]);
  });

  it("herkent soorten, frequenties en glutenvrij", () => {
    expect(isSoort("vis")).toBe(true);
    expect(isSoort("toString")).toBe(false);
    expect(isFrequentie("2w")).toBe(true);
    expect(isFrequentie("x")).toBe(false);
    expect(kanGlutenvrij(LIJST[1])).toBe(true);
    expect(kanGlutenvrij(LIJST[2])).toBe(false);
  });
});
