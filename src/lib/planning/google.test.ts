import { describe, expect, it } from "vitest";
import { googleLink } from "./google";

const dates = (van: string | null, tot: string | null, datum = "2026-12-31") =>
  new URL(googleLink({ titel: "Tandarts & co", datum, van, tot }, ["An", "Bram"])).searchParams.get("dates");

describe("Google Agenda-link", () => {
  it("vult titel, namen en tijdzone in", () => {
    const p = new URL(googleLink({ titel: "Tandarts & co", datum: "2026-12-21", van: null, tot: null }, ["An", "Bram"])).searchParams;
    expect([p.get("action"), p.get("text"), p.get("details"), p.get("ctz")]).toEqual(["TEMPLATE", "Tandarts & co", "An, Bram", "Europe/Brussels"]);
  });

  it("rekent de tijden uit, ook over middernacht en nieuwjaar", () => {
    expect(dates(null, null)).toBe("20261231/20270101");
    expect(dates("16:30", "17:15")).toBe("20261231T163000/20261231T171500");
    expect(dates("09:05", null)).toBe("20261231T090500/20261231T100500");
    expect(dates("23:30", null)).toBe("20261231T233000/20270101T003000");
    expect(dates("20:00", "01:00")).toBe("20261231T200000/20270101T010000");
  });
});
