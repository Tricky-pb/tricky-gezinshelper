// Weergave van de streak (docs/APP.md). Voorbije weken sluit de database af (streak_afsluiten); de lopende week tellen we hier mee.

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
  /** Maandag van de week waarin jullie begonnen, zolang die loopt: telt alleen mee als ze gehaald is. */
  startWeek: string | null;
  /** De lopende week is al gehaald en zit mee in `goed` en `reeks`. */
  dezeWeek: boolean;
  bericht: string | null;
};

export const MAX_WEKEN = 12;
export const MAX_GEMIST = 4;

/**
 * Telt de lopende week mee zodra iedereen zijn doel haalde. Niets wordt bewaard: vinkt iemand een sport uit of gaat
 * een doel omhoog, dan valt de week vanzelf terug, en op maandag telt de database ze maar één keer.
 */
export function streakMetWeek(s: Streak, gehaald: boolean | null, week: string): Streak {
  const teltMee = s.laatsteWeek < week || s.startWeek === week;
  if (!gehaald || !teltMee || !s.beloning || s.gewonnen) return s;
  const goed = s.goed + 1;
  return { ...s, dezeWeek: true, goed, reeks: [...s.reeks, true], beste: Math.max(s.beste, goed), bericht: null, gewonnen: goed >= s.beloning.weken ? s.beloning : null };
}

/** Hoe ver de beloning nog is. `week` is de maandag van deze week. */
export function streakTekst({ beloning, goed, laatsteWeek, startWeek, dezeWeek }: Pick<Streak, "beloning" | "goed" | "laatsteWeek" | "startWeek" | "dezeWeek">, week: string): string {
  if (!beloning) return "Kies een beloning om te starten.";
  // Met deze week is net een beloning gewonnen.
  if (laatsteWeek >= week && startWeek !== week) return "Deze week is al geteld. Vanaf maandag gaan jullie verder.";
  const over = Math.max(1, beloning.weken - goed);
  return (dezeWeek ? "Deze week telt al mee! " : "") + (over === 1 ? "Nog maar 1 goede week!" : `Nog ${over} goede weken.`);
}
