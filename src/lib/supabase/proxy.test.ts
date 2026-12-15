import { describe, expect, it } from "vitest";
import { isPublicPath } from "./proxy";

describe("isPublicPath", () => {
  it("laat de open pagina's door", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
    expect(isPublicPath("/stijl")).toBe(true);
  });

  it("vraagt een login voor de rest", () => {
    expect(isPublicPath("/menu")).toBe(false);
    expect(isPublicPath("/join/ABCDEFGH23")).toBe(false);
    expect(isPublicPath("/loginx")).toBe(false);
    expect(isPublicPath("/stijlgids")).toBe(false);
  });
});
