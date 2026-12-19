// De winkellijst lezen op de server. Alleen binnen <Suspense>.
import "server-only";
import type { eisGezin } from "@/lib/gezin/server";
import { moetAangepast } from "@/lib/menu/menu";
import { getWeekmenu } from "@/lib/menu/server";
import { bouwLijst, type LijstItem } from "./lijst";

type Context = Pick<Awaited<ReturnType<typeof eisGezin>>, "supabase" | "gezin">;

export type Winkellijst = {
  items: LijstItem[];
  van: string;
  tot: string;
  /** Aantal gerechten waarvan de ingrediënten op de lijst staan. */
  gerechten: number;
};

export async function getWinkellijst(ctx: Context): Promise<Winkellijst> {
  const { supabase, gezin } = ctx;
  const { dagen } = await getWeekmenu(ctx);
  const van = dagen[0].datum;
  const tot = dagen[dagen.length - 1].datum;

  const tabel = () => supabase.from("winkellijst_items").select("id, datum, sleutel, tekst, in_huis").eq("gezin_id", gezin.id);
  const [vinkjes, eigen] = await Promise.all([
    tabel().eq("in_huis", true).gte("datum", van).lte("datum", tot),
    tabel().is("sleutel", null).eq("gewist", false).order("created_at"),
  ]);
  if (vinkjes.error) throw vinkjes.error;
  if (eigen.error) throw eigen.error;

  return {
    van,
    tot,
    gerechten: dagen.filter((d) => d.gerecht && d.opWinkellijst).length,
    items: bouwLijst(
      dagen.map((d) => ({ ...d, aangepast: !!d.gerecht && moetAangepast(gezin.glutenvrij, d.gerecht) })),
      vinkjes.data.flatMap((v) => (v.datum && v.sleutel ? [{ datum: v.datum, sleutel: v.sleutel }] : [])),
      eigen.data.map((e) => ({ id: e.id, tekst: e.tekst, inHuis: e.in_huis })),
    ),
  };
}
