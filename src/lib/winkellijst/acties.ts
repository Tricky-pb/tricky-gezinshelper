"use server";
import { revalidatePath } from "next/cache";
import { isDatum } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import type { Bron } from "./lijst";

/** `fout` is een zin voor op het scherm. */
export type LijstUitslag = { fout?: string };

const MISLUKT: LijstUitslag = { fout: "Dat lukte niet. Probeer het opnieuw." };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function klaar(...fouten: unknown[]): LijstUitslag {
  revalidatePath("/winkellijst");
  return fouten.some(Boolean) ? MISLUKT : {};
}

function schoon(bronnen: Bron[]): Bron[] {
  return bronnen
    .filter((b) => isDatum(b?.datum) && typeof b.sleutel === "string" && typeof b.tekst === "string")
    .map(({ datum, sleutel, tekst }) => ({ datum, sleutel, tekst }));
}

/** In huis (van de lijst) of terug op de lijst. Geef bronnen voor ingrediënten, of het id van een eigen item. */
export async function zetInHuis(wat: { bronnen: Bron[]; eigenId: string | null }, inHuis: boolean): Promise<LijstUitslag> {
  const { supabase, gezin } = await eisGezin();
  if (wat.eigenId) {
    const { error } = await supabase
      .from("winkellijst_items")
      .update({ in_huis: inHuis === true })
      .match({ gezin_id: gezin.id, id: wat.eigenId });
    return klaar(error);
  }
  const { error } = await supabase.rpc("winkellijst_vinken", { gezin: gezin.id, items: schoon(wat.bronnen), in_huis: inHuis === true });
  return klaar(error);
}

export async function eigenItemToevoegen(tekst: string): Promise<LijstUitslag> {
  const t = String(tekst).trim();
  if (!t) return {};
  if (t.length > 120) return { fout: "Dat is te lang (hoogstens 120 tekens)." };
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("winkellijst_items").insert({ gezin_id: gezin.id, tekst: t });
  return klaar(error);
}

export async function eigenItemWissen(id: string): Promise<LijstUitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("winkellijst_items").update({ gewist: true }).match({ gezin_id: gezin.id, id });
  return klaar(error);
}

/**
 * Maakt de lijst leeg: alle ingrediënten in huis, eigen items weg. Alleen wat op jouw scherm stond:
 * wat iemand anders er net bij zette, blijft staan.
 */
export async function lijstLeegmaken(bronnen: Bron[], eigenIds: string[]): Promise<LijstUitslag> {
  const { supabase, gezin } = await eisGezin();
  const ids = eigenIds.filter((id) => UUID.test(id));
  const [vinken, wissen] = await Promise.all([
    supabase.rpc("winkellijst_vinken", { gezin: gezin.id, items: schoon(bronnen), in_huis: true }),
    ids.length ? supabase.from("winkellijst_items").update({ gewist: true }).eq("gezin_id", gezin.id).in("id", ids) : { error: null },
  ]);
  return klaar(vinken.error, wissen.error);
}
