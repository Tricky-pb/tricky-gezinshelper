"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eisGezin } from "@/lib/gezin/server";
import { leesGerechtForm } from "./formulier";
import { isFrequentie, type Frequentie } from "./gerecht";

export type Uitslag = { ok: boolean };

/** Een gerecht staat ook op Vandaag, Menu, Agenda en de winkellijst. */
function ververs() {
  revalidatePath("/", "layout");
}

async function zetVoorkeur(gerechtId: string, waarde: { favoriet: boolean } | { frequentie: Frequentie } | { foto_path: string } | { verborgen: boolean }): Promise<Uitslag> {
  const { supabase, gezin } = await eisGezin();
  const sleutel = { gezin_id: gezin.id, gerecht_id: String(gerechtId) };
  // Geen gewone upsert: die wil ook gezin_id en gerecht_id aanpassen, en dat mag niet (kolomrechten).
  const nieuw = await supabase
    .from("gerecht_voorkeuren")
    .upsert({ ...sleutel, ...waarde }, { onConflict: "gezin_id,gerecht_id", ignoreDuplicates: true });
  const { error } = nieuw.error ? nieuw : await supabase.from("gerecht_voorkeuren").update(waarde).match(sleutel);
  ververs();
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
 * Bewaart een gerecht (nieuw of aangepast) en gaat naar het recept. Van een standaardgerecht bewaren we
 * een eigen versie voor dit gezin: het origineel is gedeeld met andere gezinnen.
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
    const { data: oud } = await supabase.from("gerechten").select("gezin_id, soort, emoji, foto_path").eq("id", id).maybeSingle();
    if (!oud) return { fout: "Dit gerecht bestaat niet meer." };
    if (!oud.gezin_id) {
      const versie = { ...gelezen.invoer, ...(oud.soort === gelezen.invoer.soort ? { emoji: oud.emoji } : {}) };
      const sleutel = { gezin_id: gezin.id, gerecht_id: id };
      // Eerst wijzigen, anders toevoegen. Geen upsert: die wil ook de sleutel aanpassen (kolomrechten).
      const { data: gewijzigd, error } = await supabase.from("gerecht_aanpassingen").update(versie).match(sleutel).select("gerecht_id");
      if (error || (!gewijzigd.length && (await supabase.from("gerecht_aanpassingen").insert({ ...sleutel, ...versie })).error)) {
        return { fout: "Opslaan lukte niet. Probeer het opnieuw." };
      }
      if (foto && foto !== "weg") {
        const uit = await fotoVervangen(id, foto);
        if (uit.fout) return { fout: "Het recept is bewaard, maar de foto niet. Probeer de foto opnieuw." };
      }
      ververs();
      redirect(`/gerechten/${id}`);
    }
    const { error } = await supabase.from("gerechten").update(rij).eq("id", id).eq("gezin_id", gezin.id);
    if (error) return { fout: "Opslaan lukte niet. Probeer het opnieuw." };
    if (foto && oud.foto_path) await supabase.storage.from(BUCKET).remove([oud.foto_path]);
  } else {
    const { data, error } = await supabase.from("gerechten").insert({ ...rij, gezin_id: gezin.id }).select("id").single();
    if (error) return { fout: "Opslaan lukte niet. Probeer het opnieuw." };
    doel = data.id;
  }
  ververs();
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
  ververs();
  return ok ? {} : { fout: "Bewaren lukte niet. Probeer het opnieuw." };
}

/** Wist de eigen versie van een standaardgerecht. De foto van het gezin, het hartje en de frequentie blijven. */
export async function terugNaarOrigineel(id: string): Promise<{ fout: string }> {
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("gerecht_aanpassingen").delete().match({ gezin_id: gezin.id, gerecht_id: String(id) });
  if (error) return { fout: "Dat lukte niet. Probeer het opnieuw." };
  ververs();
  redirect(`/gerechten/${encodeURIComponent(String(id))}`);
}

/** Verwijdert een gerecht voor dit gezin. Het blijft bewaard, zodat het menu klopt en je het kan terugzetten. */
export async function gerechtVerwijderen(id: string): Promise<{ fout: string }> {
  const { ok } = await zetVoorkeur(id, { verborgen: true });
  if (!ok) return { fout: "Verwijderen lukte niet. Probeer het opnieuw." };
  redirect("/gerechten");
}

export async function gerechtTerugzetten(id: string): Promise<Uitslag> {
  return zetVoorkeur(id, { verborgen: false });
}

/** Wist een eigen gerecht voorgoed, met zijn foto. */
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
  ververs();
  redirect("/gerechten/verwijderd");
}
