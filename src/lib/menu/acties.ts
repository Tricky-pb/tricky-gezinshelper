"use server";
import { revalidatePath } from "next/cache";
import { isDatum } from "@/lib/datum";
import { getGerecht, getGerechten } from "@/lib/gerechten/server";
import { eisGezin } from "@/lib/gezin/server";
import { kiesGerecht, moetAangepast } from "./menu";
import { leesRijen, menuDatums } from "./server";

/** `fout` is een zin voor op het scherm. */
export type MenuUitslag = { fout?: string };

const MISLUKT: MenuUitslag = { fout: "Dat lukte niet. Probeer het opnieuw." };

function klaar(error: unknown): MenuUitslag {
  revalidatePath("/menu");
  return error ? MISLUKT : {};
}

/** Punaise: een vastgezette dag blijft staan bij een nieuw voorstel. */
export async function zetVast(datum: string, vast: boolean): Promise<MenuUitslag> {
  if (!isDatum(datum)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("weekmenu").update({ vast: vast === true }).match({ gezin_id: gezin.id, datum });
  return klaar(error);
}

export async function zetOpWinkellijst(datum: string, aan: boolean): Promise<MenuUitslag> {
  if (!isDatum(datum)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("weekmenu").update({ op_winkellijst: aan === true }).match({ gezin_id: gezin.id, datum });
  return klaar(error);
}

/** Een ander gerecht van dezelfde soort, dat deze week nog niet op het menu staat. */
export async function wisselGerecht(datum: string): Promise<MenuUitslag> {
  const ctx = await eisGezin();
  const { supabase, gezin } = ctx;
  const [rijen, gerechten] = await Promise.all([leesRijen(ctx, menuDatums()), getGerechten(supabase, gezin.id)]);
  const dag = rijen.find((r) => r.datum === datum);
  if (!dag) return MISLUKT;
  const gebruikt = new Set(rijen.flatMap((r) => r.gerecht_id ?? []));
  const nieuw = kiesGerecht(gerechten, dag.soort, { gebruikt, glutenvrij: gezin.glutenvrij, random: Math.random });
  if (!nieuw) return { fout: "Er is geen ander gerecht van deze soort. Kies er zelf een." };
  const { error } = await supabase
    .from("weekmenu")
    .update({ gerecht_id: nieuw.id, glutenvrij_aangepast: moetAangepast(gezin.glutenvrij, nieuw), op_winkellijst: true })
    .match({ gezin_id: gezin.id, datum });
  return klaar(error);
}

/** Zelf een gerecht kiezen; de soort van de dag volgt het gerecht. */
export async function kiesVoorDag(datum: string, gerechtId: string): Promise<MenuUitslag> {
  if (!isDatum(datum)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const g = await getGerecht(supabase, gezin.id, String(gerechtId));
  if (!g) return { fout: "Dit gerecht bestaat niet meer." };
  const { error } = await supabase
    .from("weekmenu")
    .update({ gerecht_id: g.id, soort: g.soort, glutenvrij_aangepast: moetAangepast(gezin.glutenvrij, g), op_winkellijst: true })
    .match({ gezin_id: gezin.id, datum });
  return klaar(error);
}

/** Verslepen: twee dagen wisselen van gerecht. */
export async function verwisselDagen(a: string, b: string): Promise<MenuUitslag> {
  if (!isDatum(a) || !isDatum(b)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.rpc("weekmenu_verwisselen", { gezin: gezin.id, dag_a: a, dag_b: b });
  return klaar(error);
}
