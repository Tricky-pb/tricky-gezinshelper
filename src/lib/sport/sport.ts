// Weekdoelen en de streak (docs/APP.md). Pure functies, met tests. Het afsluiten van een week doet de database.

export type SportLid = { id: string; naam: string; kleur: number; doel: number; magDoel: boolean; /** Heeft een eigen account. Zonder account = kind. */ account: boolean };
export type Sport = { id: string; naam: string };
export type SportLog = { lidId: string; sportId: string | null; datum: string };
/** Vooraf gepland. Gedaan = er is ook een log van hetzelfde lid, dezelfde sport en dezelfde dag. */
export type SportPlan = { lidId: string; sportId: string; datum: string };
export type SportOpDag = SportPlan & { naam: string; klaar: boolean };

export const MAX_DOEL = 14;

/**
 * De rijen met ringen: hoogstens `max` op een rij en gelijk verdeeld op aantal. Vier staan naast elkaar,
 * vijf wordt 3 + 2, zes 3 + 3. Wie een account heeft (de ouders) komt eerst.
 */
export function ringRijen<L extends { account: boolean }>(leden: L[], max = 4): L[][] {
  const opVolgorde = [...leden.filter((l) => l.account), ...leden.filter((l) => !l.account)];
  const n = opVolgorde.length;
  const rijen = Math.ceil(n / max);
  return Array.from({ length: rijen }, (_, i) => opVolgorde.slice(Math.ceil((i * n) / rijen), Math.ceil(((i + 1) * n) / rijen)));
}

/** Hoe vaak iemand deze week gesport heeft. Elke sport op elke dag telt één keer. */
export function gedaan(logs: SportLog[], lidId: string): number {
  return logs.filter((l) => l.lidId === lidId).length;
}

export function zelfdeSport(a: SportLog, b: SportLog): boolean {
  return a.lidId === b.lidId && a.sportId === b.sportId && a.datum === b.datum;
}

/** Wat er op een dag gepland is, in de volgorde van de sportlijst en dan van de leden. Een gewiste sport valt weg. */
export function geplandOpDag(planning: SportPlan[], logs: SportLog[], sporten: Sport[], leden: { id: string }[], datum: string): SportOpDag[] {
  return sporten.flatMap((s) =>
    leden.flatMap((l) => {
      const p = planning.find((x) => zelfdeSport(x, { lidId: l.id, sportId: s.id, datum }));
      return p ? [{ ...p, naam: s.naam, klaar: logs.some((x) => zelfdeSport(x, p)) }] : [];
    }),
  );
}

/** Alles van `van` tot en met `tot`, voor de agenda: wat gepland is en wat zonder planning gedaan is. */
export function sportInPeriode(planning: SportPlan[], logs: SportLog[], sporten: Sport[], leden: { id: string }[], van: string, tot: string): SportOpDag[] {
  const alles = [...planning, ...logs.filter((l): l is SportPlan => l.sportId !== null)];
  const dagen = [...new Set(alles.map((x) => x.datum))].filter((d) => d >= van && d <= tot).sort();
  return dagen.flatMap((d) => geplandOpDag(alles, logs, sporten, leden, d));
}

/** Een bolletje per gezinslid in de dagstrip: vol als iemand die dag sportte, open als er nog iets gepland staat. */
export function dagBolletjes<L extends { id: string }>(planning: SportPlan[], logs: SportLog[], leden: L[], datum: string): { lid: L; gedaan: boolean; gepland: boolean }[] {
  return leden
    .map((lid) => ({
      lid,
      gedaan: logs.some((x) => x.lidId === lid.id && x.datum === datum),
      gepland: planning.some((p) => p.lidId === lid.id && p.datum === datum && !logs.some((x) => zelfdeSport(x, p))),
    }))
    .filter((b) => b.gedaan || b.gepland);
}

/** Haalt het gezin deze week zijn doel? null = niemand heeft een doel, de week telt niet. */
export function weekGehaald(leden: SportLid[], logs: SportLog[]): boolean | null {
  const mee = leden.filter((l) => l.doel > 0);
  return mee.length ? mee.every((l) => gedaan(logs, l.id) >= l.doel) : null;
}

/** "Laurie 2×, Leni 1×": wie deze week nog moet sporten. */
export function nogTeDoen(leden: SportLid[], logs: SportLog[]): string {
  return leden
    .map((l) => ({ naam: l.naam, over: l.doel - gedaan(logs, l.id) }))
    .filter((l) => l.over > 0)
    .map((l) => `${l.naam} ${l.over}×`)
    .join(", ");
}

/** Zin onder de ringen. */
export function weekTekst(leden: SportLid[], logs: SportLog[]): string {
  const ok = weekGehaald(leden, logs);
  if (ok === null) return "Stel hieronder een weekdoel in om te starten.";
  return ok ? "Iedereen haalde zijn weekdoel!" : `Nog te sporten deze week: ${nogTeDoen(leden, logs)}.`;
}
