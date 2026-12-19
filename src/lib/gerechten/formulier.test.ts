import { describe, expect, it } from "vitest";
import { leesGerechtForm } from "./formulier";

function form(velden: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries({ naam: "Soep", soort: "veg", ...velden })) f.set(k, v);
  return f;
}
const invoer = (velden: Record<string, string>) => {
  const uit = leesGerechtForm(form(velden));
  if ("fout" in uit) throw new Error(uit.fout);
  return uit.invoer;
};

describe("formulier van een eigen gerecht", () => {
  it("maakt van elke lijn één ingrediënt of stap", () => {
    const g = invoer({ ingredienten: "- 2 uien\r\n\n  • 1 l bouillon \n* zout", stappen: "1. Snij de ui\n2) Kook 20 min\n10 min laten rusten" });
    expect(g.ingredienten).toEqual(["2 uien", "1 l bouillon", "zout"]);
    expect(g.stappen).toEqual(["Snij de ui", "Kook 20 min", "10 min laten rusten"]);
  });

  it("controleert naam, soort en tijd", () => {
    expect(leesGerechtForm(form({ naam: "  " }))).toHaveProperty("fout");
    expect(leesGerechtForm(form({ soort: "taart" }))).toHaveProperty("fout");
    for (const tijd of ["0", "-5", "1.5", "lang", "99999"]) expect(leesGerechtForm(form({ tijd }))).toHaveProperty("fout");
    expect(invoer({ tijd: "30" }).bereidingstijd_min).toBe(30);
    expect(invoer({}).bereidingstijd_min).toBeNull();
  });

  it("bewaart geen alternatief bij een gerecht dat al glutenvrij is", () => {
    expect(invoer({ alternatief: "Andere pasta" })).toMatchObject({ glutenvrij: false, glutenvrij_alternatief: "Andere pasta" });
    expect(invoer({ alternatief: "Andere pasta", glutenvrij: "on" })).toMatchObject({ glutenvrij: true, glutenvrij_alternatief: null });
  });
});
