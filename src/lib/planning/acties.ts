"use server";
import { revalidatePath } from "next/cache";
import { isDatum, vandaag, weekdag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { maandagVan } from "./taken";

/** `fout` is een zin voor op het scherm. */
export type Uitslag = { fout?: string };

const MISLUKT: Uitslag = { fout: "Dat lukte niet. Probeer het opnieuw." };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MAX_TITEL = 120;

function klaar(error: unknown): Uitslag {
  revalidatePath("/taken");
  revalidatePath("/agenda");
  revalidatePath("/vandaag");
  return error ? MISLUKT : {};
}

function leesTitel(x: unknown): { titel: string; fout?: string } {
  const titel = String(x ?? "").trim();
  if (!titel) return { titel, fout: "Geef een titel." };
  if (titel.length > MAX_TITEL) return { titel, fout: `De titel is te lang (hoogstens ${MAX_TITEL} tekens).` };
  return { titel };
}

const leesWie = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((id): id is string => typeof id === "string" && UUID.test(id)))] : []);

export type TaakInvoer = { id: string | null; titel: string; datum: string; wie: string[]; herhalend: boolean; bewaarSjabloon: boolean };

export async function taakBewaren(t: TaakInvoer): Promise<Uitslag> {
  const { titel, fout } = leesTitel(t.titel);
  if (fout) return { fout };
  if (!isDatum(t.datum)) return { fout: "Kies een dag." };
  const { supabase, gezin } = await eisGezin();
  const herhalend = t.herhalend === true;
  const rij = { titel, dag: weekdag(t.datum), week_start: herhalend ? null : maandagVan(t.datum), wie: leesWie(t.wie), herhalend };

  if (t.bewaarSjabloon === true) {
    // Bestaat het sjabloon al, dan is dat ook goed.
    const { error } = await supabase.from("taak_sjablonen").insert({ gezin_id: gezin.id, titel, volgorde: 100 });
    if (error && error.code !== "23505") return MISLUKT;
  }
  const { error } = t.id
    ? await supabase.from("taken").update(rij).match({ gezin_id: gezin.id, id: t.id })
    : await supabase.from("taken").insert({ gezin_id: gezin.id, ...rij });
  return klaar(error);
}

/** Afvinken of terug openzetten. Telt voor de week van nu. */
export async function taakKlaar(id: string, isKlaar: boolean): Promise<Uitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase
    .from("taken")
    .update({ klaar_week: isKlaar === true ? maandagVan(vandaag()) : null })
    .match({ gezin_id: gezin.id, id });
  return klaar(error);
}

export async function taakWissen(id: string): Promise<Uitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("taken").update({ gewist: true }).match({ gezin_id: gezin.id, id });
  return klaar(error);
}

export async function sjabloonWissen(id: string): Promise<Uitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("taak_sjablonen").delete().match({ gezin_id: gezin.id, id });
  return klaar(error);
}

const isUur = (x: unknown): x is string => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);

export type ActiviteitInvoer = { id: string | null; titel: string; datum: string; van: string; tot: string; wie: string[] };

/** Lege uren = de hele dag. */
export async function activiteitBewaren(a: ActiviteitInvoer): Promise<Uitslag> {
  const { titel, fout } = leesTitel(a.titel);
  if (fout) return { fout };
  if (!isDatum(a.datum)) return { fout: "Kies een datum." };
  if ((a.van && !isUur(a.van)) || (a.tot && !isUur(a.tot))) return { fout: "Dat uur klopt niet." };
  if (a.tot && !a.van) return { fout: "Vul ook in wanneer het begint." };
  if (a.tot && a.tot === a.van) return { fout: "Begin en einde zijn hetzelfde uur." };
  const { supabase, gezin } = await eisGezin();
  const rij = { titel, datum: a.datum, van: a.van || null, tot: a.tot || null, wie: leesWie(a.wie) };
  const { error } = a.id
    ? await supabase.from("activiteiten").update(rij).match({ gezin_id: gezin.id, id: a.id })
    : await supabase.from("activiteiten").insert({ gezin_id: gezin.id, ...rij });
  return klaar(error);
}

export async function activiteitKlaar(id: string, isKlaar: boolean): Promise<Uitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("activiteiten").update({ klaar: isKlaar === true }).match({ gezin_id: gezin.id, id });
  return klaar(error);
}

export async function activiteitWissen(id: string): Promise<Uitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("activiteiten").update({ gewist: true }).match({ gezin_id: gezin.id, id });
  return klaar(error);
}
