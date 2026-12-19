import { describe, expect, it } from "vitest";
import { config } from "./proxy";

// De matcher beslist waar de login gecontroleerd en ververst wordt.
const door = (pad: string) => new RegExp(`^${config.matcher[0]}$`).test(pad);

describe("proxy", () => {
  it("loopt over alle schermen, ook onder /gerechten", () => {
    for (const pad of ["/", "/gerechten", "/gerechten/nieuw", "/gerechten/z", "/menu", "/join/ABC"]) expect(door(pad), pad).toBe(true);
  });
  it("slaat foto's en iconen over", () => {
    for (const pad of ["/gerechten/z.jpg", "/icons/icon-192.png", "/_next/static/x.js", "/manifest.webmanifest"]) expect(door(pad), pad).toBe(false);
  });
});
