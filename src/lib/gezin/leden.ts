// Controle van het onboarding-formulier, vóór de aanroep van gezin_maken.
export type NieuwLid = { naam: string; kleur: number; ik: boolean };

export type Controle =
  | { ok: true; naam: string; leden: NieuwLid[] }
  | { ok: false; fout: string };

export const MAX_LEDEN = 12;

export function controleerGezin(naamRuw: string, ledenRuw: unknown): Controle {
  const naam = naamRuw.trim();
  if (!naam) return { ok: false, fout: "Geef je gezin een naam." };
  if (naam.length > 80) return { ok: false, fout: "De naam van het gezin is te lang." };
  if (!Array.isArray(ledenRuw)) return { ok: false, fout: "Voeg minstens één gezinslid toe." };

  const leden: NieuwLid[] = ledenRuw
    .map((l) => ({
      naam: String((l as NieuwLid)?.naam ?? "").trim(),
      kleur: Number((l as NieuwLid)?.kleur ?? 0),
      ik: (l as NieuwLid)?.ik === true,
    }))
    .filter((l) => l.naam !== "");

  if (leden.length === 0) return { ok: false, fout: "Voeg minstens één gezinslid toe." };
  if (leden.length > MAX_LEDEN) return { ok: false, fout: `Hoogstens ${MAX_LEDEN} gezinsleden.` };
  if (leden.some((l) => l.naam.length > 40)) return { ok: false, fout: "Een naam is te lang (hoogstens 40 tekens)." };
  if (leden.some((l) => !Number.isInteger(l.kleur) || l.kleur < 0 || l.kleur > 3)) {
    return { ok: false, fout: "Kies voor elk gezinslid een kleur." };
  }
  const ik = leden.filter((l) => l.ik).length;
  if (ik !== 1) return { ok: false, fout: "Duid aan wie jij bent." };

  return { ok: true, naam, leden };
}
