// Gerechten lezen op de server. Alleen binnen <Suspense>.
import "server-only";
import type { Tables } from "@/lib/supabase/database.types";
import type { createClient } from "@/lib/supabase/server";
import { isFrequentie, isSoort, type Gerecht } from "./gerecht";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const VELDEN =
  "id, gezin_id, naam, soort, emoji, foto_path, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron, updated_at" as const;

const VERSIE =
  "gerecht_id, naam, soort, emoji, bereidingstijd_min, glutenvrij, glutenvrij_alternatief, ingredienten, stappen, bron, updated_at" as const;

type Rij = Omit<Tables<"gerechten">, "created_at">;

async function maakGerechten(supabase: Supabase, gezinId: string, rijen: Rij[]): Promise<Gerecht[]> {
  const [{ data: voorkeuren, error }, { data: aanpassingen, error: fout }] = await Promise.all([
    supabase.from("gerecht_voorkeuren").select("gerecht_id, favoriet, frequentie, foto_path, verborgen").eq("gezin_id", gezinId),
    supabase.from("gerecht_aanpassingen").select(VERSIE).eq("gezin_id", gezinId),
  ]);
  if (error ?? fout) throw error ?? fout;
  /** De eigen versie van een standaardgerecht gaat overal voor op het origineel. */
  const versies = new Map((aanpassingen ?? []).map(({ gerecht_id, ...versie }) => [gerecht_id, versie]));
  const perGerecht = new Map((voorkeuren ?? []).map((v) => [v.gerecht_id, v]));
  /** Pad in Storage: van een eigen gerecht, of de foto die het gezin bij een standaardgerecht zette. */
  const eigenFoto = (r: Rij) => (r.gezin_id ? r.foto_path : (perGerecht.get(r.id)?.foto_path ?? null));
  // Die foto's zijn privé: maak links die een uur werken.
  const paden = rijen.flatMap((r) => eigenFoto(r) ?? []);
  const links = new Map<string, string>();
  if (paden.length) {
    const { data } = await supabase.storage.from("gerechten").createSignedUrls(paden, 3600);
    data?.forEach((l) => l.path && l.signedUrl && links.set(l.path, l.signedUrl));
  }
  return rijen.map((rij) => {
    const { gezin_id, foto_path, soort, updated_at, ...rest } = { ...rij, ...versies.get(rij.id) };
    const eigen = eigenFoto(rij);
    const v = perGerecht.get(rest.id);
    return {
      ...rest,
      soort: isSoort(soort) ? soort : "veg",
      gewijzigd: updated_at,
      eigen: gezin_id !== null,
      aangepast: versies.has(rest.id),
      foto: (eigen && links.get(eigen)) || (gezin_id ? null : foto_path),
      favoriet: v?.favoriet ?? false,
      verborgen: v?.verborgen ?? false,
      frequentie: isFrequentie(v?.frequentie) ? v.frequentie : "m",
    };
  });
}

/** Alle gerechten van het gezin (standaard en eigen), op naam. Ook de verwijderde (`verborgen`): die kunnen nog op het menu staan. */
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
