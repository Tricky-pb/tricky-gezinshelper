// Leest een recept uit de HTML van een receptensite (schema.org Recipe). Pure functies, met tests.
import { parse, type HTMLElement } from "node-html-parser";

export type GelezenRecept = {
  naam: string;
  minuten: number | null;
  ingredienten: string[];
  stappen: string[];
  /** Adres van de foto op de site. */
  foto: string | null;
  /** Naam van de site, bv. "colruyt.be". */
  bron: string;
};

const MAX_LIJNEN = 60;
type Json = Record<string, unknown>;
const isObject = (x: unknown): x is Json => typeof x === "object" && x !== null && !Array.isArray(x);
const lijst = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x]);

/** Gewone tekst per lijn: HTML-tags en -tekens weg, dubbele spaties weg. */
function tekstLijnen(x: unknown): string[] {
  if (typeof x !== "string") return [];
  const metLijnen = x.replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, "\n");
  // Twee keer: sommige sites coderen tekens in hun JSON dubbel (&amp;eacute;).
  const tekst = parse(parse(metLijnen).textContent).textContent;
  return tekst
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}
const eenLijn = (x: unknown) => tekstLijnen(x).join(" ");

/** "PT1H30M" → 90. Onbekend of nul → null. */
export function minutenVan(duur: unknown): number | null {
  const m = typeof duur === "string" && /^P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:[\d.]+S)?)?$/i.exec(duur.trim());
  if (!m) return null;
  const n = Math.round(Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0));
  return n >= 1 && n <= 1440 ? n : null;
}

function stappenVan(x: unknown): string[] {
  return lijst(x).flatMap((stap): string[] => {
    if (typeof stap === "string") return tekstLijnen(stap);
    if (!isObject(stap)) return [];
    if (stap.itemListElement !== undefined) {
      // HowToSection: de naam van het deel komt bij de eerste stap ("Saus: smelt de boter").
      const stappen = stappenVan(stap.itemListElement);
      const naam = eenLijn(stap.name).replace(/:$/, "");
      const deel = /^(bereiding(swijze)?|instructies|stappen)$/i.test(naam) ? "" : naam;
      return deel && stappen.length ? [`${deel}: ${stappen[0]}`, ...stappen.slice(1)] : stappen;
    }
    if (isObject(stap.item)) return stappenVan(stap.item);
    const tekst = tekstLijnen(stap.text);
    return tekst.length ? tekst : tekstLijnen(stap.name);
  });
}

function fotoVan(x: unknown, pagina: URL): string | null {
  for (const f of lijst(x)) {
    const adres = isObject(f) ? (f.url ?? f.contentUrl) : f;
    if (typeof adres !== "string" || !adres.trim()) continue;
    const url = URL.parse(adres.trim(), pagina);
    if (url && /^https?:$/.test(url.protocol)) return url.href;
  }
  return null;
}

function isRecept(x: Json): boolean {
  return lijst(x["@type"]).some((t) => typeof t === "string" && /(^|[/:])Recipe$/.test(t));
}

/** Zoekt het recept, ook in "@graph" of dieper in de pagina. */
function zoekRecept(x: unknown, diep = 0): Json | null {
  if (diep > 8) return null;
  if (Array.isArray(x)) {
    for (const deel of x) {
      const r = zoekRecept(deel, diep + 1);
      if (r) return r;
    }
    return null;
  }
  if (!isObject(x)) return null;
  return isRecept(x) ? x : zoekRecept(Object.values(x), diep + 1);
}

function uitJsonLd(html: HTMLElement): Json | null {
  for (const script of html.querySelectorAll("script")) {
    if (!/^application\/ld\+json/i.test(script.getAttribute("type")?.trim() ?? "")) continue;
    // Regeleinden midden in een tekst mogen niet in JSON, maar komen toch voor.
    const json = script.rawText.replace(/^\s*(<!--|\/\/<!\[CDATA\[|<!\[CDATA\[)|(-->|\/\/\]\]>|\]\]>)\s*$/g, "").replace(/[\u0000-\u001f]+/g, " ");
    try {
      const r = zoekRecept(JSON.parse(json));
      if (r) return r;
    } catch {
      // Kapotte JSON: probeer het volgende blok.
    }
  }
  return null;
}

/** Oudere sites: itemscope en itemprop in de HTML zelf. */
function uitMicrodata(html: HTMLElement): Json | null {
  const blok = html.querySelectorAll("[itemtype]").find((e) => /schema\.org\/Recipe\/?$/i.test(e.getAttribute("itemtype")?.trim() ?? ""));
  if (!blok) return null;
  // Alleen wat van het recept zelf is, niet van bv. de auteur of een beoordeling erin.
  const eigen = (naam: string) =>
    blok.querySelectorAll(`[itemprop~="${naam}"]`).filter((e) => {
      let p = e.parentNode;
      while (p && p !== blok) {
        if (p.hasAttribute("itemscope") && !/HowTo|ItemList/i.test(p.getAttribute("itemtype") ?? "")) return false;
        p = p.parentNode;
      }
      return true;
    });
  const waarde = (naam: string) => {
    const e = eigen(naam)[0];
    return e && (e.getAttribute("content") ?? e.getAttribute("datetime") ?? e.getAttribute("src") ?? e.getAttribute("href") ?? e.innerHTML);
  };
  const ingredienten = eigen("recipeIngredient");
  return {
    name: waarde("name"),
    totalTime: waarde("totalTime"),
    prepTime: waarde("prepTime"),
    cookTime: waarde("cookTime"),
    image: waarde("image"),
    recipeIngredient: (ingredienten.length ? ingredienten : eigen("ingredients")).map((e) => e.getAttribute("content") ?? e.textContent),
    recipeInstructions: eigen("recipeInstructions").map((e) => e.innerHTML),
  };
}

/** Het recept op een pagina, of null als er geen (bruikbaar) recept in staat. */
export function leesRecept(htmlTekst: string, adres: string): GelezenRecept | null {
  const html = parse(htmlTekst, { comment: false, blockTextElements: { script: true, style: false, noscript: false } });
  const pagina = new URL(adres);
  const r = uitJsonLd(html) ?? uitMicrodata(html);
  if (!r) return null;

  const naam = eenLijn(r.name).slice(0, 120).trim();
  const ingredienten = lijst(r.recipeIngredient ?? r.ingredients).flatMap(tekstLijnen).slice(0, MAX_LIJNEN);
  const stappen = stappenVan(r.recipeInstructions).slice(0, MAX_LIJNEN);
  if (!naam || (!ingredienten.length && !stappen.length)) return null;

  const som = (minutenVan(r.prepTime) ?? 0) + (minutenVan(r.cookTime) ?? 0);
  return {
    naam,
    minuten: minutenVan(r.totalTime) ?? (som > 0 && som <= 1440 ? som : null),
    ingredienten,
    stappen,
    foto: fotoVan(r.image, pagina),
    bron: pagina.hostname.replace(/^www\./, ""),
  };
}
