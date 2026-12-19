import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { initialen } from "./gezin/initialen";
import { KLAAR, NAV_ITEMS } from "./navigatie";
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

  it("toont alleen knoppen naar schermen die bestaan", () => {
    expect(NAV_ITEMS.map((i) => i.naam)).toEqual(["Vandaag", "Menu", "Taken", "Agenda", "Sport"]);
    for (const href of KLAAR) expect(existsSync(`src/app${href}/page.tsx`), href).toBe(true);
  });

  it("maakt initialen die verschillen binnen het gezin", () => {
    expect(initialen("Lotte", ["Lotte", "Patriek"])).toBe("L");
    expect(initialen("Lotte", ["Lotte", "Lars"])).toBe("Lo");
    expect(initialen("  ")).toBe("?");
  });
});
