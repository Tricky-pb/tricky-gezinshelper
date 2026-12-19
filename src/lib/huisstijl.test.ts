import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { initialen } from "./gezin/initialen";
import { actieveNav, NAV_ITEMS } from "./navigatie";
import { leesThema } from "./thema";

describe("huisstijl", () => {
  it("kent alleen licht, donker en systeem", () => {
    expect(leesThema("light")).toBe("light");
    expect(leesThema("dark")).toBe("dark");
    expect(leesThema(null)).toBe("systeem");
    expect(leesThema("paars")).toBe("systeem");
  });

  it("heeft in beide donkere blokken dezelfde kleuren", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const blok = (kop: string) => {
      const start = css.indexOf("{", css.indexOf(kop)) + 1;
      return css.slice(start, css.indexOf("}", start)).split("\n").map((r) => r.trim()).filter(Boolean);
    };
    const gekozen = blok(':root[data-theme="dark"]');
    expect(gekozen.length).toBeGreaterThan(30);
    expect(blok(':root:not([data-theme="light"])')).toEqual(gekozen);
  });

  it("toont de juiste knop als actief", () => {
    expect(NAV_ITEMS.map((i) => i.naam)).toEqual(["Vandaag", "Menu", "Taken", "Agenda", "Sport"]);
    expect(actieveNav("/menu")).toBe("/menu");
    expect(actieveNav("/menu/x")).toBe("/menu");
    expect(actieveNav("/menukaart")).toBeNull();
    expect(actieveNav("/")).toBeNull();
  });

  it("maakt initialen die verschillen binnen het gezin", () => {
    expect(initialen("Lotte", ["Lotte", "Patriek"])).toBe("L");
    expect(initialen("Lotte", ["Lotte", "Lars"])).toBe("Lo");
    expect(initialen("  ")).toBe("?");
  });
});
