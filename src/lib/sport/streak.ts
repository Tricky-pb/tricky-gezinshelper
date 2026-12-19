// Weergave van de streak (docs/APP.md). De regels zelf staan in de database: streak_afsluiten.

export type Beloning = { id: string; emoji: string; naam: string; weken: number };

export type Streak = {
  beloning: Beloning | null;
  gewonnen: Beloning | null;
  goed: number;
  gemist: number;
  maxGemist: number;
  reeks: boolean[];
  beste: number;
  /** Maandag van de laatst afgesloten week. */
  laatsteWeek: string;
  bericht: string | null;
};

export const MAX_WEKEN = 12;
export const MAX_GEMIST = 4;

/** Hoe ver de beloning nog is. `week` is de maandag van deze week. */
export function streakTekst({ beloning, goed, laatsteWeek }: Pick<Streak, "beloning" | "goed" | "laatsteWeek">, week: string): string {
  if (!beloning) return "Kies een beloning om te starten.";
  if (laatsteWeek >= week) return "Vanaf maandag tellen de weken mee.";
  const over = Math.max(1, beloning.weken - goed);
  return over === 1 ? "Nog maar 1 goede week!" : `Nog ${over} goede weken.`;
}
