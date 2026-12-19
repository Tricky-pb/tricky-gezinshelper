import { describe, expect, it } from "vitest";
import { dagKort, dagLang, dagnaam, groet, isDatum, periode, plusDagen, vandaag, weekdag } from "./datum";

describe("datum", () => {
  it("neemt de Belgische dag, niet die van de server", () => {
    expect(vandaag(new Date("2026-12-19T23:30:00Z"))).toBe("2026-12-20");
    expect(vandaag(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
    expect(vandaag(new Date("2026-07-01T22:01:00Z"))).toBe("2026-07-02");
  });
  it("rekent over maanden, jaren en zomertijd", () => {
    expect(plusDagen("2026-12-29", 6)).toBe("2027-01-04");
    expect(plusDagen("2026-03-28", 2)).toBe("2026-03-30");
    expect(plusDagen("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("kent de weekdag en de labels", () => {
    expect(weekdag("2026-12-21")).toBe(0);
    expect(dagnaam("2026-12-25")).toBe("vrijdag");
    expect(dagKort("2026-12-21")).toBe("Ma 21");
    expect(periode("2026-12-15", "2026-12-21")).toBe("15 – 21 december");
    expect(periode("2026-12-29", "2027-01-04")).toBe("29 december – 4 januari");
  });
  it("weigert rommel", () => {
    expect(isDatum("2026-12-21")).toBe(true);
    for (const x of ["2026-02-30", "21-12-2026", "", null]) expect(isDatum(x)).toBe(false);
  });
});

describe("groet en dagLang", () => {
  it("volgt het uur in België", () => {
    expect(groet(new Date("2026-12-19T10:59:00Z"))).toBe("Goedemorgen");
    expect(groet(new Date("2026-12-19T11:00:00Z"))).toBe("Goedemiddag");
    expect(groet(new Date("2026-12-19T17:00:00Z"))).toBe("Goedenavond");
    expect(groet(new Date("2026-12-18T23:30:00Z"))).toBe("Goedemorgen");
  });
  it("schrijft de dag voluit", () => expect(dagLang("2026-12-19")).toBe("zaterdag 19 december"));
});
