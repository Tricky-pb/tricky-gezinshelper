// Gerechten lezen op de server. Alleen binnen <Suspense>.
import "server-only";
import type { Tables } from "@/lib/supabase/database.types";
import type { createClient } from "@/lib/supabase/server";
import { isFrequentie, isSoort, type Gerecht } from "./gerecht";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const VELDEN =
  "id, gezin_id, naam, soort, emoji, foto_path, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron" as const;

type Rij = Omit<Tables<"gerechten">, "created_at" | "updated_at">;

async function maakGerechten(supabase: Supabase, gezinId: string, rijen: Rij[]): Promise<Gerecht[]> {
  const { data: voorkeuren, error } = await supabase
    .from("gerecht_voorkeuren")
    .select("gerecht_id, favoriet, frequentie")
    .eq("gezin_id", gezinId);
  if (error) throw error;
  const perGerecht = new Map(voorkeuren.map((v) => [v.gerecht_id, v]));
  return rijen.map(({ gezin_id, foto_path, soort, ...rest }) => {
    const v = perGerecht.get(rest.id);
    return {
      ...rest,
      soort: isSoort(soort) ? soort : "veg",
      eigen: gezin_id !== null,
      foto: foto_path,
      favoriet: v?.favoriet ?? false,
      frequentie: isFrequentie(v?.frequentie) ? v.frequentie : "m",
    };
  });
}

/** Alle gerechten die het gezin ziet (standaard en eigen), op naam. */
export async function getGerechten(supabase: Supabase, gezinId: string): Promise<Gerecht[]> {
  const { data, error } = await supabase.from("gerechten").select(VELDEN).order("naam");
  if (error) throw error;
  const lijst = await maakGerechten(supabase, gezinId, data);
  return lijst.sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
}

/** Eén gerecht, of null als het niet bestaat of van een ander gezin is. */
export async function getGerecht(supabase: Supabase, gezinId: string, id: string): Promise<Gerecht | null> {
  const { data, error } = await supabase.from("gerechten").select(VELDEN).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? (await maakGerechten(supabase, gezinId, [data]))[0] : null;
}
