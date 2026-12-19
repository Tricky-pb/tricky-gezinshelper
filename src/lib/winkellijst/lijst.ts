// De winkellijst uit het weekmenu, per afdeling (docs/APP.md). Pure functies, met tests.
import { plat, type Gerecht } from "@/lib/gerechten/gerecht";

export const AFDELINGEN = {
  groenten: { naam: "Groenten en fruit", emoji: "🥦" },
  vlees_vis: { naam: "Vlees en vis", emoji: "🥩" },
  zuivel: { naam: "Zuivel en eieren", emoji: "🥛" },
  overig: { naam: "Droog, sauzen en overig", emoji: "🥫" },
} as const;

export type Afdeling = keyof typeof AFDELINGEN;
export const AFDELING_LIJST = Object.keys(AFDELINGEN) as Afdeling[];

// Van boven naar onder: de eerste regel die past, wint. Vergeleken wordt met plat(): kleine letters, geen accenten.
const REGELS: [Afdeling, RegExp][] = [
  // Uit een potje, blik of doos, ook al staat er een groente, vlees of melk in de naam.
  ["overig", /bouillon|kokosmelk|pindakaas|paprikapoeder|tomaten(blokjes|puree|saus|passata|stukjes)|gepelde tomaten|pepersaus|azijn|kikkererwt|preisel|cappelletti/],
  // Anders wint "salade" of "look".
  ["vlees_vis", /garna(al|len)/],
  [
    "groenten",
    /witloof|champignon|paddenstoel|mango|bessen|sjalot|\bprei|\bui(en|tjes)?\b|tomaat|tomaten|paprika|wortel|courgette|aubergine|\bsla|sla\b|salade|spinazie|broccoli|bloemkool|asperge|komkommer|aardappel|krieltjes|look|citroen|appel|peterselie|bieslook|basilicum|kervel|munt|selder|pastinaak|waterkers|pompoen|\bmais|erwt|\bboon|bonen|avocado|banaan|fruit|gember|spruit|koolrabi|rucola|groenten\b/,
  ],
  [
    "vlees_vis",
    /kip|parelhoen|gehakt|vlees|worst|spek|ham\b|pancetta|zalm|kabeljauw|forel|\brog|\bvis\b|tonijn|ballen\b|balletjes|steak|biefstuk|filet|burger|bacon|scampi|lams|frikandel/,
  ],
  ["zuivel", /melk|\broom|boter|kaas|yoghurt|\bei(eren|tjes|dooiers?)?\b|mozzarella|burrata|gruyere|parmezaan|feta|mascarpone|creme|slagroom/],
];

export function afdelingVan(tekst: string): Afdeling {
  const t = plat(tekst);
  return REGELS.find(([, regel]) => regel.test(t))?.[0] ?? "overig";
}

/** Een ingrediënt van een gerecht op een dag: daaraan hangt het vinkje. */
export type Bron = { datum: string; sleutel: string; tekst: string };

export type LijstItem = {
  /** Uniek op het scherm. */
  id: string;
  tekst: string;
  /** In hoeveel gerechten dit staat (met dezelfde tekst). */
  aantal: number;
  afdeling: Afdeling;
  inHuis: boolean;
  /** Namen van de gerechten. */
  voor: string[];
  bronnen: Bron[];
  /** Id van een eigen item, anders null. */
  eigenId: string | null;
};

type MenuDag = {
  datum: string;
  gerecht: Pick<Gerecht, "id" | "naam" | "ingredienten" | "glutenvrij_alternatief"> | null;
  opWinkellijst: boolean;
  /** Is de glutenvrije aanpassing nodig? */
  aangepast: boolean;
};

const GLUTENVRIJ = "Glutenvrij: ";
const KRAANWATER = /^[\d.,/ ]*(l|dl|cl|ml)? ?water$/;

export function sleutelVan(gerechtId: string, tekst: string): string {
  return `${gerechtId}:${plat(tekst)}`.slice(0, 400);
}

/**
 * Maakt de lijst. Dezelfde tekst uit meerdere gerechten wordt één lijn, met hoeveel keer.
 * Is maar een deel ervan in huis, dan staat de rest nog op de lijst.
 */
export function bouwLijst(
  dagen: MenuDag[],
  vinkjes: { datum: string; sleutel: string }[],
  eigen: { id: string; tekst: string; inHuis: boolean }[],
): LijstItem[] {
  const inHuis = new Set(vinkjes.map((v) => `${v.datum} ${v.sleutel}`));
  const lijst = new Map<string, LijstItem>();

  for (const { datum, gerecht, opWinkellijst, aangepast } of dagen) {
    if (!gerecht || !opWinkellijst) continue;
    const teksten = gerecht.ingredienten.filter((t) => !KRAANWATER.test(plat(t)));
    if (aangepast && gerecht.glutenvrij_alternatief) teksten.push(GLUTENVRIJ + gerecht.glutenvrij_alternatief);

    const gehad = new Set<string>();
    for (const tekst of teksten) {
      const sleutel = sleutelVan(gerecht.id, tekst);
      if (gehad.has(sleutel)) continue;
      gehad.add(sleutel);
      const klaar = inHuis.has(`${datum} ${sleutel}`);
      const id = `${klaar ? "huis" : "lijst"} ${plat(tekst)}`;
      const bron = { datum, sleutel, tekst: tekst.slice(0, 400) };
      const item = lijst.get(id);
      if (item) {
        item.aantal++;
        item.bronnen.push(bron);
        if (!item.voor.includes(gerecht.naam)) item.voor.push(gerecht.naam);
      } else {
        lijst.set(id, {
          id,
          tekst,
          aantal: 1,
          afdeling: tekst.startsWith(GLUTENVRIJ) ? "overig" : afdelingVan(tekst),
          inHuis: klaar,
          voor: [gerecht.naam],
          bronnen: [bron],
          eigenId: null,
        });
      }
    }
  }

  const eigenItems = eigen.map((e) => ({
    id: e.id, tekst: e.tekst, aantal: 1, afdeling: afdelingVan(e.tekst), inHuis: e.inHuis, voor: [], bronnen: [], eigenId: e.id,
  }));
  return [...lijst.values(), ...eigenItems];
}

/** "2 uien" in twee gerechten wordt "2 uien (2×)"; bij "zout" zegt het aantal niets. */
export function itemTekst(item: Pick<LijstItem, "tekst" | "aantal">): string {
  return item.aantal > 1 && /\d/.test(item.tekst) ? `${item.tekst} (${item.aantal}×)` : item.tekst;
}

/** Wat nog te kopen is, per afdeling, zonder lege afdelingen. */
export function perAfdeling<I extends Pick<LijstItem, "afdeling" | "inHuis">>(items: I[]): { afdeling: Afdeling; items: I[] }[] {
  return AFDELING_LIJST.map((afdeling) => ({
    afdeling,
    items: items.filter((i) => !i.inHuis && i.afdeling === afdeling),
  })).filter((g) => g.items.length);
}
