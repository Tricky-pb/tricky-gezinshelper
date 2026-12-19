// Taken en activiteiten lezen op de server. Alleen binnen <Suspense>.
import "server-only";
import { plusDagen } from "@/lib/datum";
import type { eisGezin } from "@/lib/gezin/server";
import type { Activiteit } from "./agenda";
import type { Taak } from "./taken";

type Context = Pick<Awaited<ReturnType<typeof eisGezin>>, "supabase" | "gezin">;

export type Lid = { id: string; naam: string; kleur: number };

export async function getLeden({ supabase, gezin }: Context): Promise<Lid[]> {
  const { data, error } = await supabase.from("gezinsleden").select("id, naam, kleur").eq("gezin_id", gezin.id).order("volgorde");
  if (error) throw error;
  return data;
}

/** Herhalende taken, taken vanaf deze week, en oudere die nog open zijn of deze week klaar raakten. */
export async function getTaken({ supabase, gezin }: Context, dezeWeek: string): Promise<Taak[]> {
  const { data, error } = await supabase
    .from("taken")
    .select("id, titel, dag, week_start, wie, herhalend, klaar_week")
    .eq("gezin_id", gezin.id)
    .eq("gewist", false)
    .or(`herhalend.is.true,week_start.gte.${dezeWeek},klaar_week.is.null,klaar_week.gte.${dezeWeek}`)
    .order("created_at");
  if (error) throw error;
  return data.map((t) => ({
    id: t.id,
    titel: t.titel,
    dag: t.dag,
    weekStart: t.week_start,
    wie: t.wie,
    herhalend: t.herhalend,
    klaarWeek: t.klaar_week,
  }));
}

export async function getSjablonen({ supabase, gezin }: Context): Promise<{ id: string; titel: string }[]> {
  const { data, error } = await supabase.from("taak_sjablonen").select("id, titel").eq("gezin_id", gezin.id).order("volgorde").order("created_at");
  if (error) throw error;
  return data;
}

/** Activiteiten vanaf een week terug; verder terugkijken kan (nog) niet. */
export async function getActiviteiten({ supabase, gezin }: Context, nu: string): Promise<Activiteit[]> {
  const { data, error } = await supabase
    .from("activiteiten")
    .select("id, titel, datum, van, tot, wie, klaar")
    .eq("gezin_id", gezin.id)
    .eq("gewist", false)
    .gte("datum", plusDagen(nu, -7))
    .order("datum")
    .limit(1000);
  if (error) throw error;
  return data.map((a) => ({ ...a, van: a.van?.slice(0, 5) ?? null, tot: a.tot?.slice(0, 5) ?? null }));
}
