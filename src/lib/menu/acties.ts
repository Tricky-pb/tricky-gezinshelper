"use server";
import { revalidatePath } from "next/cache";
import { isDatum } from "@/lib/datum";
import { getGerecht, getGerechten } from "@/lib/gerechten/server";
import { eisGezin } from "@/lib/gezin/server";
import { kiesGerecht, leesAantallen, maakVoorstel, moetAangepast, type Aantallen } from "./menu";
import { leesRijen, menuDatums } from "./server";

/** `fout` is een zin voor op het scherm. */
export type MenuUitslag = { fout?: string };

const MISLUKT: MenuUitslag = { fout: "Dat lukte niet. Probeer het opnieuw." };

function klaar(error: unknown): MenuUitslag {
  revalidatePath("/menu");
  revalidatePath("/vandaag");
  revalidatePath("/agenda");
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
  if (!g || g.verborgen) return { fout: "Dit gerecht bestaat niet meer." };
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

/** Nieuw voorstel voor alle dagen die niet vastgezet zijn. */
export async function nieuwVoorstel(): Promise<MenuUitslag> {
  const ctx = await eisGezin();
  const { supabase, gezin } = ctx;
  const datums = menuDatums();
  const [rijen, gerechten] = await Promise.all([leesRijen(ctx, datums), getGerechten(supabase, gezin.id)]);
  const dagen = maakVoorstel({
    datums,
    // Een vastgezette dag zonder gerecht (het gerecht is verwijderd) krijgt gewoon een nieuw gerecht.
    behoud: new Map(rijen.filter((r) => r.vast && r.gerecht_id).map((r) => [r.datum, r])),
    gerechten,
    aantallen: leesAantallen(gezin.menu_aantallen),
    glutenvrij: gezin.glutenvrij,
  });
  const leeg = rijen.filter((r) => r.vast && !r.gerecht_id).map((r) => r.datum);
  if (leeg.length) {
    await supabase.from("weekmenu").update({ vast: false }).eq("gezin_id", gezin.id).is("gerecht_id", null).in("datum", leeg);
  }
  const { error } = await supabase.rpc("weekmenu_opslaan", { gezin: gezin.id, dagen, vervang: true });
  return klaar(error);
}

/** Aantal dagen per soort en glutenvrij, voor het hele gezin. Geldt vanaf het volgende voorstel. */
export async function zetMenuInstellingen(deel: { aantallen?: Aantallen; glutenvrij?: boolean }): Promise<MenuUitslag> {
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase
    .from("gezinnen")
    .update({
      ...(deel.aantallen && { menu_aantallen: leesAantallen(deel.aantallen) }),
      ...(deel.glutenvrij !== undefined && { glutenvrij: deel.glutenvrij === true }),
    })
    .eq("id", gezin.id);
  revalidatePath("/instellingen");
  revalidatePath("/gerechten", "layout");
  return klaar(error);
}
