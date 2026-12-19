"use server";
import { revalidatePath } from "next/cache";
import { eisGezin } from "@/lib/gezin/server";
import { isFrequentie, type Frequentie } from "./gerecht";

export type Uitslag = { ok: boolean };

async function zetVoorkeur(gerechtId: string, waarde: { favoriet: boolean } | { frequentie: Frequentie }): Promise<Uitslag> {
  const { supabase, gezin } = await eisGezin();
  const sleutel = { gezin_id: gezin.id, gerecht_id: String(gerechtId) };
  // Geen gewone upsert: die wil ook gezin_id en gerecht_id aanpassen, en dat mag niet (kolomrechten).
  const nieuw = await supabase
    .from("gerecht_voorkeuren")
    .upsert({ ...sleutel, ...waarde }, { onConflict: "gezin_id,gerecht_id", ignoreDuplicates: true });
  const { error } = nieuw.error ? nieuw : await supabase.from("gerecht_voorkeuren").update(waarde).match(sleutel);
  revalidatePath("/gerechten", "layout");
  return { ok: !error };
}

/** Hartje aan of uit, voor het hele gezin. */
export async function zetFavoriet(gerechtId: string, favoriet: boolean): Promise<Uitslag> {
  return zetVoorkeur(gerechtId, { favoriet: favoriet === true });
}

/** Hoe vaak het gerecht mag terugkomen in het weekmenu. */
export async function zetFrequentie(gerechtId: string, frequentie: string): Promise<Uitslag> {
  if (!isFrequentie(frequentie)) return { ok: false };
  return zetVoorkeur(gerechtId, { frequentie });
}
