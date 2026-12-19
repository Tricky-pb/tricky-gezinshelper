"use server";
import { eisGezin } from "@/lib/gezin/server";
import { leesLink } from "./link";
import { haalOp, OphaalFout } from "./ophalen";
import { leesRecept, type GelezenRecept } from "./recept";

export type ImportUitslag = { fout: string } | { recept: GelezenRecept; /** De foto van de site; de browser verkleint en bewaart hem. */ foto: Blob | null };

const MAX_PAGINA = 5_000_000;
const MAX_FOTO = 3_500_000; // een antwoord van Vercel is hoogstens 4,5 MB

/** Haalt het recept van een receptensite. Bewaart niets: dat doet het formulier, na controle. */
export async function receptVanLink(link: string): Promise<ImportUitslag> {
  await eisGezin();
  const url = leesLink(String(link).slice(0, 4000));
  if (!url) return { fout: "Dat is geen geldige link. Kopieer het adres van de receptpagina, bv. https://…" };

  let pagina;
  try {
    pagina = await haalOp(url.href, "text/html,application/xhtml+xml", MAX_PAGINA);
  } catch (e) {
    const status = e instanceof OphaalFout ? e.message : "";
    if (/^Status (401|403|405|406|429|451)/.test(status)) return { fout: "Deze site laat niet toe dat de app het recept ophaalt. Neem het zelf over met + Nieuw bij Gerechten." };
    if (/^Status (404|410)/.test(status)) return { fout: "Deze pagina bestaat niet (meer). Kijk de link na." };
    return { fout: "Ik kon deze pagina niet openen. Kijk de link na of probeer het later opnieuw." };
  }
  const tekenset = /charset="?([\w-]+)/i.exec(pagina.type)?.[1] ?? "utf-8";
  let html: string;
  try {
    html = new TextDecoder(tekenset).decode(pagina.inhoud);
  } catch {
    html = pagina.inhoud.toString("utf8");
  }
  const recept = leesRecept(html, pagina.adres);
  if (!recept) return { fout: "Op deze pagina vond ik geen recept. Open het recept zelf (niet een overzicht) en plak die link." };

  let foto: Blob | null = null;
  if (recept.foto) {
    try {
      const f = await haalOp(recept.foto, "image/jpeg,image/png,image/webp", MAX_FOTO);
      if (/^image\/(jpeg|png|webp|avif|gif)/i.test(f.type)) foto = new Blob([new Uint8Array(f.inhoud)], { type: f.type.split(";")[0] });
    } catch {
      // Zonder foto is het recept ook bruikbaar.
    }
  }
  return { recept, foto };
}
