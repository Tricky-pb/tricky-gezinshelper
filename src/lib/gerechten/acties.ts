"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eisGezin } from "@/lib/gezin/server";
import { leesGerechtForm } from "./formulier";
import { isFrequentie, type Frequentie } from "./gerecht";

export type Uitslag = { ok: boolean };

async function zetVoorkeur(gerechtId: string, waarde: { favoriet: boolean } | { frequentie: Frequentie } | { foto_path: string }): Promise<Uitslag> {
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

const BUCKET = "gerechten";

/**
 * Bewaart een eigen gerecht (nieuw of aangepast) en gaat naar het recept.
 * formData: id (leeg bij nieuw), de velden van GerechtForm, en foto: een pad in Storage,
 * "weg" om de foto te wissen, of leeg om niets te veranderen.
 */
export async function gerechtOpslaan(form: FormData): Promise<{ fout: string }> {
  const gelezen = leesGerechtForm(form);
  if ("fout" in gelezen) return gelezen;
  const { supabase, gezin } = await eisGezin();
  const id = String(form.get("id") ?? "");
  const foto = String(form.get("foto") ?? "");
  if (foto && foto !== "weg" && !foto.startsWith(`${gezin.id}/`)) return { fout: "Deze foto hoort niet bij jullie gezin." };

  const rij = { ...gelezen.invoer, ...(foto ? { foto_path: foto === "weg" ? null : foto } : {}) };
  let doel = id;
  if (id) {
    const { data: oud } = await supabase.from("gerechten").select("foto_path").eq("id", id).eq("gezin_id", gezin.id).maybeSingle();
    if (!oud) return { fout: "Dit gerecht bestaat niet meer." };
    const { error } = await supabase.from("gerechten").update(rij).eq("id", id).eq("gezin_id", gezin.id);
    if (error) return { fout: "Opslaan lukte niet. Probeer het opnieuw." };
    if (foto && oud.foto_path) await supabase.storage.from(BUCKET).remove([oud.foto_path]);
  } else {
    const { data, error } = await supabase.from("gerechten").insert({ ...rij, gezin_id: gezin.id }).select("id").single();
    if (error) return { fout: "Opslaan lukte niet. Probeer het opnieuw." };
    doel = data.id;
  }
  revalidatePath("/gerechten", "layout");
  redirect(`/gerechten/${doel}`);
}

/**
 * Zet een andere foto bij een gerecht. `pad` staat al in Storage. Bij een standaardgerecht geldt de foto
 * alleen voor dit gezin: die gerechten zijn gedeeld met andere gezinnen.
 */
export async function fotoVervangen(gerechtId: string, pad: string): Promise<{ fout?: string }> {
  const { supabase, gezin } = await eisGezin();
  const id = String(gerechtId);
  if (typeof pad !== "string" || !pad.startsWith(`${gezin.id}/`)) return { fout: "Deze foto hoort niet bij jullie gezin." };
  const { data: gerecht } = await supabase.from("gerechten").select("gezin_id, foto_path").eq("id", id).maybeSingle();
  let oud: string | null | undefined;
  let ok = false;
  if (gerecht?.gezin_id) {
    oud = gerecht.foto_path;
    ok = !(await supabase.from("gerechten").update({ foto_path: pad }).match({ id, gezin_id: gezin.id })).error;
  } else if (gerecht) {
    const { data } = await supabase.from("gerecht_voorkeuren").select("foto_path").match({ gezin_id: gezin.id, gerecht_id: id }).maybeSingle();
    oud = data?.foto_path;
    ok = (await zetVoorkeur(id, { foto_path: pad })).ok;
  }
  // Ruim het bestand op dat niemand meer gebruikt: de oude foto, of de nieuwe als bewaren mislukte.
  const weg = ok ? oud : pad;
  if (weg && weg !== (ok ? pad : oud)) await supabase.storage.from(BUCKET).remove([weg]);
  revalidatePath("/gerechten", "layout");
  return ok ? {} : { fout: "Bewaren lukte niet. Probeer het opnieuw." };
}

/** Wist een eigen gerecht met zijn foto. */
export async function gerechtWissen(id: string): Promise<{ fout: string }> {
  const { supabase, gezin } = await eisGezin();
  const { data, error } = await supabase
    .from("gerechten")
    .delete()
    .eq("id", String(id))
    .eq("gezin_id", gezin.id)
    .select("foto_path")
    .maybeSingle();
  if (error || !data) return { fout: "Verwijderen lukte niet. Probeer het opnieuw." };
  if (data.foto_path) await supabase.storage.from(BUCKET).remove([data.foto_path]);
  revalidatePath("/gerechten", "layout");
  redirect("/gerechten");
}
