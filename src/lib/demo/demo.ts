// Leest wat de oude demo (design/gezinshelper.html) bewaarde en bepaalt wat er nieuw is. Pure functies, met tests.
import { maandagVan } from "@/lib/planning/taken";
import { plusDagen, weekdag } from "@/lib/datum";
import { isFrequentie, isSoort, plat, SOORTEN, type Frequentie, type Soort } from "@/lib/gerechten/gerecht";

/** Volgorde van de standaardgerechten in de demo: zij gaf ze om beurt "2w", "m" en "s" als beginwaarde. */
const DEMO_IDS = "z,k,v,s,p,pn,vp,rw,c,o,r,i,w,a,g,b,e,t,f1,f2,f3,f4,f5,q1,q2,q3,q4,q5,q6,q7,q8,q9,q10,q11,q12,q13,q14,q15,q16,q17,q18,q19,q20,q21,q22".split(",");
const MAX = 300;

type Ruw = Record<string, unknown>;
const isRuw = (x: unknown): x is Ruw => typeof x === "object" && x !== null && !Array.isArray(x);
const objecten = (x: unknown): Ruw[] => (Array.isArray(x) ? x.filter(isRuw).slice(0, MAX) : []);
const tekst = (x: unknown, max: number): string => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max).trim() : "");
const teksten = (x: unknown, max: number): string[] => (Array.isArray(x) ? x.slice(0, MAX).flatMap((t) => tekst(t, max) || []) : []);
const dagVan = (x: unknown): number | null => (/^[0-6]$/.test(String(x)) ? Number(x) : null);
const uur = (x: unknown): string | null => (typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : null);

export type DemoGerecht = {
  id: string;
  naam: string;
  soort: Soort;
  bereidingstijd_min: number | null;
  glutenvrij: boolean;
  glutenvrij_alternatief: string | null;
  ingredienten: string[];
  stappen: string[];
};
export type Demo = {
  gerechten: DemoGerecht[];
  /** Per gerecht (id van de demo) wat afwijkt van de beginwaarde. */
  voorkeuren: { id: string; favoriet: boolean; frequentie: Frequentie }[];
  taken: { titel: string; dag: number | null; herhalend: boolean; wie: string[] }[];
  activiteiten: { titel: string; dag: number; van: string | null; tot: string | null; wie: string[] }[];
  sjablonen: string[];
  sporten: string[];
  beloningen: { emoji: string; naam: string; weken: number }[];
};

/** Foto die in de demo bij een eigen gerecht zat, als data-URL. */
export const FOTO = /data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+/;

/** Wat de demo in localStorage zette (sleutel "weekmenu"), of null als het dat niet is. */
export function leesDemo(json: string): Demo | null {
  let d: unknown;
  try {
    d = JSON.parse(json.trim());
    // Wie de waarde met aanhalingstekens kopieert, plakt JSON in JSON.
    if (typeof d === "string") d = JSON.parse(d);
  } catch {
    return null;
  }
  if (!isRuw(d) || !["custom", "tasks", "acts", "names"].some((k) => Array.isArray((d as Ruw)[k]))) return null;

  const namen = teksten(d.names, 40);
  const wie = (x: unknown) => (Array.isArray(x) ? [...new Set(x.flatMap((i) => namen[Number(i)] ?? []))] : []);

  const gerechten = objecten(d.custom).flatMap((g): DemoGerecht[] => {
    const naam = tekst(g.n, 120);
    if (!naam || !isSoort(g.c)) return [];
    const minuten = Math.round(Number(g.t));
    const glutenvrij = !!g.gf;
    return [
      {
        id: String(g.id),
        naam,
        soort: g.c,
        bereidingstijd_min: minuten >= 1 && minuten <= 1440 ? minuten : null,
        glutenvrij,
        glutenvrij_alternatief: glutenvrij ? null : tekst(g.alt, 300) || null,
        ingredienten: teksten(g.ing, 300).slice(0, 60),
        stappen: teksten(g.st, 2000).slice(0, 60),
      },
    ];
  });

  const freq = isRuw(d.freq) ? d.freq : {};
  const fav = isRuw(d.fav) ? d.fav : {};
  const voorkeuren = [...DEMO_IDS, ...gerechten.map((g) => g.id)].flatMap((id, i) => {
    const favoriet = !!fav[id];
    const begin = i < DEMO_IDS.length ? (["2w", "m", "s"] as const)[i % 3] : "m";
    const gekozen = freq[id];
    const frequentie: Frequentie = isFrequentie(gekozen) && gekozen !== begin ? gekozen : "m";
    return favoriet || frequentie !== "m" ? [{ id, favoriet, frequentie }] : [];
  });

  return {
    gerechten,
    voorkeuren,
    // Sport komt in de app uit de sportlijst; afgewerkte eenmalige taken zijn geschiedenis.
    taken: objecten(d.tasks).flatMap((t) => {
      const titel = tekst(t.n, 120);
      const herhalend = !!t.rep;
      if (!titel || t.kind === "sport" || (t.st === "done" && !herhalend)) return [];
      return [{ titel, dag: dagVan(t.day), herhalend, wie: wie(t.who) }];
    }),
    activiteiten: objecten(d.acts).flatMap((a) => {
      const titel = tekst(a.n, 120);
      const dag = dagVan(a.day);
      const van = uur(a.f);
      const tot = van && uur(a.t) !== van ? uur(a.t) : null;
      return titel && dag !== null ? [{ titel, dag, van, tot, wie: wie(a.who) }] : [];
    }),
    sjablonen: teksten(d.presets, 120),
    sporten: teksten(d.sp, 60),
    beloningen: objecten(isRuw(d.sk) ? d.sk.rw : null).flatMap((b) => {
      const naam = tekst(b.n, 60);
      const weken = Math.round(Number(b.w));
      return naam ? [{ naam, emoji: tekst(b.e, 16) || "⭐", weken: weken >= 1 && weken <= 12 ? weken : 5 }] : [];
    }),
  };
}

/** Wat het gezin al heeft. Ook gewiste taken en afspraken, zodat die niet terugkomen. */
export type Bestaand = {
  leden: { id: string; naam: string }[];
  gerechten: { id: string; naam: string }[];
  /** Gerechten waar het gezin zelf al een hartje of frequentie koos. */
  gekozen: string[];
  taken: { titel: string; dag: number; herhalend: boolean }[];
  activiteiten: { titel: string; datum: string; van: string | null }[];
  sjablonen: string[];
  sporten: string[];
  beloningen: string[];
};

/** Alles wat nog niet in de app staat. Twee keer overnemen voegt dus niets dubbel toe. */
export function nieuwUitDemo(demo: Demo, al: Bestaand, vandaag: string) {
  /** Houdt alleen wat nog niet bestaat, ook binnen de lijst zelf. */
  const nieuw = <T>(lijst: T[], sleutel: (x: T) => string, bestaat: Iterable<string>): T[] => {
    const gezien = new Set(bestaat);
    return lijst.filter((x) => !gezien.has(sleutel(x)) && gezien.add(sleutel(x)));
  };
  const namen = (lijst: string[], bestaat: string[]) => nieuw(lijst, plat, bestaat.map(plat));
  const onbekend = new Set<string>();
  const leden = (wie: string[]) =>
    wie.flatMap((naam) => {
      const lid = al.leden.find((l) => plat(l.naam) === plat(naam));
      if (!lid) onbekend.add(naam);
      return lid ? [lid.id] : [];
    });
  /** De eerstvolgende keer dat het die weekdag is, vandaag inbegrepen. */
  const volgende = (dag: number) => plusDagen(vandaag, (dag - weekdag(vandaag) + 7) % 7);

  const gerechten = nieuw(demo.gerechten, (g) => plat(g.naam), al.gerechten.map((g) => plat(g.naam)));
  const nieuweIds = new Set(gerechten.map((g) => g.id));
  const gekend = new Set(al.gerechten.map((g) => g.id));
  const gekozen = new Set(al.gekozen);

  const taakSleutel = (t: { titel: string; dag: number | null; herhalend: boolean }) => `${t.herhalend}|${t.dag}|${plat(t.titel)}`;
  // Een taak zonder dag kreeg bij het overnemen een dag: vergelijk die alleen op titel.
  const taken = nieuw(demo.taken, taakSleutel, al.taken.flatMap((t) => [taakSleutel(t), taakSleutel({ ...t, dag: null })]));
  const actSleutel = (titel: string, dag: number, van: string | null) => `${dag}|${van?.slice(0, 5) ?? ""}|${plat(titel)}`;
  const activiteiten = nieuw(
    demo.activiteiten,
    (a) => actSleutel(a.titel, a.dag, a.van),
    al.activiteiten.map((a) => actSleutel(a.titel, weekdag(a.datum), a.van)),
  );

  return {
    gerechten,
    voorkeuren: demo.voorkeuren.filter((v) => nieuweIds.has(v.id) || (gekend.has(v.id) && !gekozen.has(v.id))),
    taken: taken.map((t) => {
      const datum = t.dag === null ? vandaag : volgende(t.dag);
      return { titel: t.titel, dag: weekdag(datum), week_start: t.herhalend ? null : maandagVan(datum), herhalend: t.herhalend, wie: leden(t.wie) };
    }),
    activiteiten: activiteiten.map((a) => ({ titel: a.titel, datum: volgende(a.dag), van: a.van, tot: a.tot, wie: leden(a.wie) })),
    sjablonen: namen(demo.sjablonen, al.sjablonen),
    sporten: namen(demo.sporten, al.sporten),
    beloningen: nieuw(demo.beloningen, (b) => plat(b.naam), al.beloningen.map(plat)),
    /** Namen uit de demo die geen gezinslid zijn: hun taken en afspraken komen zonder naam mee. */
    onbekend: [...onbekend],
  };
}

export const emojiVan = (soort: Soort) => SOORTEN[soort].emoji;
