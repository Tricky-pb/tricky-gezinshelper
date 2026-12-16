// De vier gezinskleuren (docs/APP.md, Huisstijl): licht, fel en tekst.
export const GEZINSKLEUREN = [
  { naam: "blauw", licht: "#D6E4FA", fel: "#4A90E2", tekst: "#1B4A8A" },
  { naam: "roze", licht: "#F8DCEB", fel: "#E5509A", tekst: "#8A2260" },
  { naam: "oranje", licht: "#FBE3CC", fel: "#F28C28", tekst: "#8A4A0E" },
  { naam: "turquoise", licht: "#D3EEE9", fel: "#1FA894", tekst: "#14665A" },
] as const;

export function gezinskleur(index: number) {
  return GEZINSKLEUREN[((index % 4) + 4) % 4];
}
