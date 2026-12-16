import { describe, expect, it } from "vitest";
import { controleerGezin } from "./leden";

const papa = { naam: "Patriek", kleur: 0, ik: true };

describe("controleerGezin", () => {
  it("aanvaardt een gewoon gezin en laat lege rijen weg", () => {
    const r = controleerGezin("  Gezin Bleys ", [papa, { naam: " Lotte ", kleur: 1, ik: false }, { naam: "", kleur: 2, ik: false }]);
    expect(r).toEqual({
      ok: true,
      naam: "Gezin Bleys",
      leden: [papa, { naam: "Lotte", kleur: 1, ik: false }],
    });
  });

  it("wil een naam, leden en precies één 'ik'", () => {
    expect(controleerGezin("", [papa]).ok).toBe(false);
    expect(controleerGezin("Gezin", []).ok).toBe(false);
    expect(controleerGezin("Gezin", [{ ...papa, ik: false }]).ok).toBe(false);
    expect(controleerGezin("Gezin", [papa, { ...papa, naam: "Ander" }]).ok).toBe(false);
  });

  it("weigert foute kleuren en te veel leden", () => {
    expect(controleerGezin("Gezin", [{ ...papa, kleur: 7 }]).ok).toBe(false);
    const veel = Array.from({ length: 13 }, (_, i) => ({ naam: `L${i}`, kleur: 0, ik: i === 0 }));
    expect(controleerGezin("Gezin", veel).ok).toBe(false);
  });
});
