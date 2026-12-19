// Het weekmenu lezen op de server, en ontbrekende dagen aanvullen. Alleen binnen <Suspense>.
import "server-only";
import { plusDagen, vandaag } from "@/lib/datum";
import { isSoort, type Gerecht, type Soort } from "@/lib/gerechten/gerecht";
import { getGerechten } from "@/lib/gerechten/server";
import type { eisGezin } from "@/lib/gezin/server";
import { leesAantallen, maakVoorstel } from "./menu";

type Context = Pick<Awaited<ReturnType<typeof eisGezin>>, "supabase" | "gezin">;

export type Dag = { datum: string; soort: Soort; gerecht: Gerecht | null; vast: boolean; opWinkellijst: boolean };

/** De zeven dagen van het menu: vandaag en de zes dagen erna. */
export function menuDatums(): string[] {
  const start = vandaag();
  return Array.from({ length: 7 }, (_, i) => plusDagen(start, i));
}

export async function leesRijen({ supabase, gezin }: Context, datums: string[]) {
  const { data, error } = await supabase
    .from("weekmenu")
    .select("datum, soort, gerecht_id, vast, op_winkellijst")
    .eq("gezin_id", gezin.id)
    .gte("datum", datums[0])
    .lte("datum", datums[datums.length - 1])
    .order("datum");
  if (error) throw error;
  return data.map((r) => ({ ...r, soort: isSoort(r.soort) ? r.soort : ("veg" as Soort) }));
}

export async function getWeekmenu(ctx: Context): Promise<{ dagen: Dag[]; gerechten: Gerecht[] }> {
  const { supabase, gezin } = ctx;
  const datums = menuDatums();
  const [gerechten, gelezen] = await Promise.all([getGerechten(supabase, gezin.id), leesRijen(ctx, datums)]);
  let rijen = gelezen;

  if (rijen.length < datums.length) {
    const dagen = maakVoorstel({
      datums,
      behoud: new Map(rijen.map((r) => [r.datum, r])),
      gerechten,
      aantallen: leesAantallen(gezin.menu_aantallen),
      glutenvrij: gezin.glutenvrij,
    });
    // Deed een ander toestel dit net ook, dan blijft wat er al staat. Daarom opnieuw lezen.
    const { error } = await supabase.rpc("weekmenu_opslaan", { gezin: gezin.id, dagen, vervang: false });
    if (error) throw error;
    rijen = await leesRijen(ctx, datums);
  }

  const perId = new Map(gerechten.map((g) => [g.id, g]));
  return {
    gerechten,
    dagen: rijen.map((r) => ({
      datum: r.datum,
      soort: r.soort,
      gerecht: (r.gerecht_id && perId.get(r.gerecht_id)) || null,
      vast: r.vast,
      opWinkellijst: r.op_winkellijst,
    })),
  };
}
