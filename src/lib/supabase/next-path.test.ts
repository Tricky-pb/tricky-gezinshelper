import { describe, expect, it } from "vitest";
import { veiligNext } from "./next-path";

describe("veiligNext", () => {
  it("houdt paden binnen de app", () => {
    expect(veiligNext("/join/ABCDEFGH23")).toBe("/join/ABCDEFGH23");
    expect(veiligNext("/menu?dag=2")).toBe("/menu?dag=2");
  });

  it("stuurt al de rest naar /", () => {
    expect(veiligNext(null)).toBe("/");
    expect(veiligNext("")).toBe("/");
    expect(veiligNext("https://example.com")).toBe("/");
    expect(veiligNext("//example.com")).toBe("/");
    expect(veiligNext("/\\example.com")).toBe("/");
  });
});
