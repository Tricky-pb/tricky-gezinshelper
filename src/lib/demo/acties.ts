"use server";
import { revalidatePath } from "next/cache";
import { vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { emojiVan, leesDemo, nieuwUitDemo } from "./demo";

export type Overzicht = {
  aantal: Record<"gerechten" | "voorkeuren" | "taken" | "activiteiten" | "sjablonen" | "sporten" | "beloningen", number>;
  /** Id's uit de demo van de gerechten die nieuw zijn: daarvan bewaart de browser de foto. */
  nieuweGerechten: string[];
  onbekend: string[];
};

async function plan(json: string) {
  const demo = leesDemo(String(json));
  if (!demo) return null;
  const ctx = await eisGezin();
  const { supabase, gezin } = ctx;
  const van = { gezin_id: gezin.id };
  const [leden, gerechten, voorkeuren, taken, activiteiten, sjablonen, sporten, beloningen] = await Promise.all([
    supabase.from("gezinsleden").select("id, naam").match(van),
    supabase.from("gerechten").select("id, naam"),
    supabase.from("gerecht_voorkeuren").select("gerecht_id, favoriet, frequentie").match(van),
    supabase.from("taken").select("titel, dag, herhalend").match(van),
    supabase.from("activiteiten").select("titel, datum, van").match(van),
    supabase.from("taak_sjablonen").select("titel").match(van),
    supabase.from("sporten").select("naam").match(van),
    supabase.from("beloningen").select("naam").match(van),
  ]);
  const fout = [leden, gerechten, voorkeuren, taken, activiteiten, sjablonen, sporten, beloningen].find((r) => r.error)?.error;
  if (fout) throw fout;
  const nieuw = nieuwUitDemo(
    demo,
    {
      leden: leden.data ?? [],
      gerechten: gerechten.data ?? [],
      gekozen: (voorkeuren.data ?? []).filter((v) => v.favoriet || v.frequentie !== "m").map((v) => v.gerecht_id),
      taken: taken.data ?? [],
      activiteiten: activiteiten.data ?? [],
      sjablonen: (sjablonen.data ?? []).map((s) => s.titel),
      sporten: (sporten.data ?? []).map((s) => s.naam),
      beloningen: (beloningen.data ?? []).map((b) => b.naam),
    },
    vandaag(),
  );
  return { ...ctx, nieuw, metRij: new Set((voorkeuren.data ?? []).map((v) => v.gerecht_id)) };
}

const ONLEESBAAR = { fout: "Dit zijn geen gegevens van de demo. Kopieer de tekst opnieuw, helemaal van { tot }." };

/** Telt wat er nieuw is, zonder iets te bewaren. `json` is de tekst van de demo zonder foto's. */
export async function demoBekijken(json: string): Promise<Overzicht | { fout: string }> {
  const p = await plan(json);
  if (!p) return ONLEESBAAR;
  const { gerechten, voorkeuren, taken, activiteiten, sjablonen, sporten, beloningen, onbekend } = p.nieuw;
  return {
    aantal: {
      gerechten: gerechten.length,
      voorkeuren: voorkeuren.length,
      taken: taken.length,
      activiteiten: activiteiten.length,
      sjablonen: sjablonen.length,
      sporten: sporten.length,
      beloningen: beloningen.length,
    },
    nieuweGerechten: gerechten.map((g) => g.id),
    onbekend,
  };
}

/** Voegt toe wat nieuw is; wijzigt of wist niets. `fotos`: pad in Storage per id van de demo. */
export async function demoOvernemen(json: string, fotos: Record<string, string>): Promise<{ fout?: string }> {
  const p = await plan(json);
  if (!p) return ONLEESBAAR;
  const { supabase, gezin, nieuw, metRij } = p;
  const van = { gezin_id: gezin.id };
  const fouten: unknown[] = [];
  const noteer = (r: { error: unknown }) => {
    if (r.error) fouten.push(r.error);
  };

  const ids = new Map<string, string>();
  for (const { id, ...g } of nieuw.gerechten) {
    const pad = fotos[id];
    const foto_path = typeof pad === "string" && pad.startsWith(`${gezin.id}/`) ? pad : null;
    const r = await supabase.from("gerechten").insert({ ...van, ...g, emoji: emojiVan(g.soort), foto_path }).select("id").single();
    noteer(r);
    if (r.data) ids.set(id, r.data.id);
    else if (foto_path) await supabase.storage.from("gerechten").remove([foto_path]);
  }
  const isNieuw = new Set(nieuw.gerechten.map((g) => g.id));
  const voorkeuren = nieuw.voorkeuren.flatMap(({ id, ...v }) => {
    const gerecht_id = isNieuw.has(id) ? ids.get(id) : id;
    return gerecht_id ? [{ gerecht_id, ...v }] : [];
  });
  const rijen = voorkeuren.filter((v) => !metRij.has(v.gerecht_id));
  if (rijen.length) noteer(await supabase.from("gerecht_voorkeuren").insert(rijen.map((v) => ({ ...van, ...v }))));
  // Een rij zonder eigen keuze (bv. met alleen een foto) vullen we aan.
  for (const { gerecht_id, ...v } of voorkeuren.filter((x) => metRij.has(x.gerecht_id))) {
    noteer(await supabase.from("gerecht_voorkeuren").update(v).match({ ...van, gerecht_id }));
  }
  if (nieuw.taken.length) noteer(await supabase.from("taken").insert(nieuw.taken.map((t) => ({ ...van, ...t }))));
  if (nieuw.activiteiten.length) noteer(await supabase.from("activiteiten").insert(nieuw.activiteiten.map((a) => ({ ...van, ...a }))));
  if (nieuw.sjablonen.length) noteer(await supabase.from("taak_sjablonen").insert(nieuw.sjablonen.map((titel) => ({ ...van, titel, volgorde: 100 }))));
  if (nieuw.sporten.length) noteer(await supabase.from("sporten").insert(nieuw.sporten.map((naam) => ({ ...van, naam, volgorde: 100 }))));
  if (nieuw.beloningen.length) noteer(await supabase.from("beloningen").insert(nieuw.beloningen.map((b) => ({ ...van, ...b, volgorde: 100 }))));

  revalidatePath("/", "layout");
  if (!fouten.length) return {};
  console.error("demo overnemen", fouten);
  return { fout: "Niet alles is overgenomen. Probeer het gerust opnieuw: wat er al staat, komt er niet dubbel bij." };
}
