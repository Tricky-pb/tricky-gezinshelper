// Het weekmenu-algoritme (docs/APP.md). Pure functies: de willekeur komt binnen als `random`, zodat tests hem kunnen sturen.
import { VRIJDAG, weekdag } from "@/lib/datum";
import { FREQUENTIES, kanGlutenvrij, type Gerecht, type Soort } from "@/lib/gerechten/gerecht";

export type Random = () => number;

/** Soorten die je zelf verdeelt; vrijdag is altijd friet. */
export const MENU_SOORTEN = ["vis", "veg", "kip", "vlees"] as const;
export type Aantallen = Record<(typeof MENU_SOORTEN)[number], number>;
export const STANDAARD_AANTALLEN: Aantallen = { vis: 2, veg: 2, kip: 1, vlees: 1 };

/** Leest menu_aantallen uit de database; wat ontbreekt of niet klopt, wordt 0. */
export function leesAantallen(json: unknown): Aantallen {
  const bron = (json && typeof json === "object" ? json : {}) as Record<string, unknown>;
  const getal = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 6 ? x : 0);
  return { vis: getal(bron.vis), veg: getal(bron.veg), kip: getal(bron.kip), vlees: getal(bron.vlees) };
}

export type Kandidaat = Pick<Gerecht, "id" | "soort" | "glutenvrij" | "glutenvrij_alternatief" | "frequentie" | "verborgen">;
export type MenuKeuze = { soort: Soort; gerecht_id: string | null; glutenvrij_aangepast: boolean };
export type MenuDag = MenuKeuze & { datum: string };

/** Toon je bij dit gerecht de glutenvrije aanpassing? */
export function moetAangepast(glutenvrij: boolean, g: Pick<Kandidaat, "glutenvrij" | "glutenvrij_alternatief">): boolean {
  return glutenvrij && !g.glutenvrij && !!g.glutenvrij_alternatief;
}

/** Kiest een gerecht van een soort, gewogen naar frequentie; nooit een verwijderd gerecht. Geen kandidaat: null. */
export function kiesGerecht<K extends Kandidaat>(
  gerechten: K[],
  soort: Soort,
  opties: { gebruikt?: ReadonlySet<string>; glutenvrij: boolean; random: Random },
): K | null {
  const kandidaten = gerechten.filter(
    (g) => !g.verborgen && g.soort === soort && !opties.gebruikt?.has(g.id) && (!opties.glutenvrij || kanGlutenvrij(g)),
  );
  let rest = opties.random() * kandidaten.reduce((som, g) => som + FREQUENTIES[g.frequentie].gewicht, 0);
  for (const g of kandidaten) {
    rest -= FREQUENTIES[g.frequentie].gewicht;
    if (rest < 0) return g;
  }
  return kandidaten.at(-1) ?? null;
}

function schud<T>(lijst: T[], random: Random): T[] {
  const uit = lijst.slice();
  for (let i = uit.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [uit[i], uit[j]] = [uit[j], uit[i]];
  }
  return uit;
}

type Invoer = {
  /** De dagen van het menu, op volgorde. */
  datums: string[];
  /** Dagen die blijven staan: vastgezet (nieuw voorstel) of al ingevuld (aanvullen). */
  behoud: ReadonlyMap<string, { soort: Soort; gerecht_id: string | null }>;
  gerechten: Kandidaat[];
  aantallen: Aantallen;
  glutenvrij: boolean;
  random?: Random;
};

/** Maakt een voorstel voor alle dagen die niet in `behoud` zitten. */
export function maakVoorstel({ datums, behoud, gerechten, aantallen, glutenvrij, random = Math.random }: Invoer): MenuDag[] {
  const vrij = datums.filter((d) => !behoud.has(d) && weekdag(d) !== VRIJDAG);

  // Wat blijft staan, telt mee: het gerecht is gebruikt en de soort is al een keer ingevuld.
  const gebruikt = new Set<string>();
  const over: Aantallen = { ...aantallen };
  for (const d of datums) {
    const dag = behoud.get(d);
    if (!dag) continue;
    if (dag.gerecht_id) gebruikt.add(dag.gerecht_id);
    if (dag.soort !== "friet" && over[dag.soort] > 0) over[dag.soort]--;
  }

  const herhaal = (a: Aantallen): Soort[] => MENU_SOORTEN.flatMap((s) => Array<Soort>(a[s]).fill(s));
  const alle = herhaal(aantallen);
  const soorten = schud(herhaal(over), random).slice(0, vrij.length);
  while (soorten.length < vrij.length) {
    soorten.push(alle.length ? alle[Math.floor(random() * alle.length)] : "veg");
  }

  // Zoek een volgorde zonder twee keer dezelfde soort na elkaar, ook naast dagen die blijven staan.
  // Lukt dat niet, neem dan de volgorde met de minste herhalingen.
  let verdeling = new Map<string, Soort>();
  let minste = Infinity;
  for (let poging = 0; poging < 60 && minste > 0; poging++) {
    const geschud = schud(soorten, random);
    const proef = new Map(vrij.map((d, i) => [d, geschud[i]]));
    const reeks = datums.map((d) => behoud.get(d)?.soort ?? proef.get(d) ?? "friet");
    const herhalingen = reeks.filter((s, i) => i > 0 && s === reeks[i - 1]).length;
    if (herhalingen < minste) {
      minste = herhalingen;
      verdeling = proef;
    }
  }

  return datums
    .filter((d) => !behoud.has(d))
    .map((datum) => {
      const soort = verdeling.get(datum) ?? "friet";
      const gerecht = kiesGerecht(gerechten, soort, { gebruikt, glutenvrij, random });
      if (gerecht) gebruikt.add(gerecht.id);
      return { datum, soort, gerecht_id: gerecht?.id ?? null, glutenvrij_aangepast: !!gerecht && moetAangepast(glutenvrij, gerecht) };
    });
}

/** Dagen om zelf te verdelen: alles behalve vrijdag. */
export const VRIJE_DAGEN = 6;

export const VOORKEUZES: { naam: string; aantallen: Aantallen }[] = [
  { naam: "Standaard", aantallen: STANDAARD_AANTALLEN },
  { naam: "Meer vis", aantallen: { vis: 3, veg: 1, kip: 1, vlees: 1 } },
  { naam: "Meer vegetarisch", aantallen: { vis: 1, veg: 3, kip: 1, vlees: 1 } },
  { naam: "Meer kip", aantallen: { vis: 1, veg: 2, kip: 2, vlees: 1 } },
];

export function zelfdeAantallen(a: Aantallen, b: Aantallen): boolean {
  return MENU_SOORTEN.every((s) => a[s] === b[s]);
}

/** Zin onder de plus- en minknoppen. */
export function uitlegAantallen(a: Aantallen): string {
  const som = MENU_SOORTEN.reduce((n, s) => n + a[s], 0);
  const dagen = (n: number) => `${n} ${n === 1 ? "dag" : "dagen"}`;
  if (som === VRIJE_DAGEN) return "Samen 6 dagen, en vrijdag is frietdag.";
  if (som < VRIJE_DAGEN) return `Samen ${dagen(som)} van de 6. De app vult ${dagen(VRIJE_DAGEN - som)} zelf aan.`;
  return `Samen ${dagen(som)}, maar er zijn er 6. Elke week ${som === VRIJE_DAGEN + 1 ? "valt" : "vallen"} er ${som - VRIJE_DAGEN} weg.`;
}

/** Zin op de knop Nieuw voorstel. */
export function uitlegVoorstel(dagen: { vast: boolean; gerecht: unknown }[]): string {
  const vast = dagen.filter((d) => d.vast && d.gerecht).length;
  const nieuw = dagen.length - vast;
  if (!vast) return `vervangt alle ${nieuw}`;
  return `${nieuw} ${nieuw === 1 ? "nieuw" : "nieuwe"}, ${vast} ${vast === 1 ? "blijft" : "blijven"} staan`;
}
