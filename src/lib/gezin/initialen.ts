/** Eén letter, of twee als iemand anders in het gezin met dezelfde letter begint. */
export function initialen(naam: string, alleNamen: readonly string[] = []): string {
  const letters = Array.from(naam.trim());
  if (letters.length === 0) return "?";
  const eerste = letters[0].toUpperCase();
  const zelfde = alleNamen.filter((n) => Array.from(n.trim())[0]?.toUpperCase() === eerste).length;
  return zelfde > 1 ? eerste + (letters[1] ?? "").toLowerCase() : eerste;
}
