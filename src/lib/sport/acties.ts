"use server";
import { revalidatePath } from "next/cache";
import { isDatum, plusDagen, vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { maandagVan } from "@/lib/planning/taken";
import { MAX_DOEL } from "./sport";
import { MAX_GEMIST, MAX_WEKEN } from "./streak";

/** `fout` is een zin voor op het scherm. */
export type SportUitslag = { fout?: string };

const MISLUKT: SportUitslag = { fout: "Dat lukte niet. Probeer het opnieuw." };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function klaar(error: unknown): SportUitslag {
  revalidatePath("/sport");
  revalidatePath("/vandaag");
  revalidatePath("/agenda");
  return error ? MISLUKT : {};
}

export async function sportLoggen(l: { lidId: string; sportId: string; datum: string; gedaan: boolean }): Promise<SportUitslag> {
  if (!UUID.test(l.lidId) || !UUID.test(l.sportId) || !isDatum(l.datum)) return MISLUKT;
  const nu = vandaag();
  // Een afgesloten week telt al voor de streak.
  if (l.datum < maandagVan(nu)) return { fout: "Die week is al afgesloten." };
  if (l.datum > nu) return { fout: "Die dag moet nog komen." };
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.rpc("sport_loggen", { gezin: gezin.id, gezinslid: l.lidId, sport: l.sportId, dag: l.datum, gedaan: l.gedaan === true });
  return klaar(error);
}

/** Sport vooraf plannen of terug weghalen, deze en volgende week. Telt pas mee als ze afgevinkt is. */
export async function sportPlannen(p: { lidIds: string[]; sportId: string; datum: string; gepland: boolean }): Promise<SportUitslag> {
  const leden = Array.isArray(p.lidIds) ? p.lidIds : [];
  if (!leden.length || leden.length > 50 || !leden.every((id) => UUID.test(id)) || !UUID.test(p.sportId) || !isDatum(p.datum)) return MISLUKT;
  const nu = vandaag();
  const gepland = p.gepland === true;
  if (gepland && p.datum < nu) return { fout: "Die dag is al voorbij." };
  if (p.datum < maandagVan(nu) || p.datum > plusDagen(maandagVan(nu), 13)) return { fout: "Plannen kan voor deze en volgende week." };
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.rpc("sport_plannen", { gezin: gezin.id, gezinsleden: leden, sport: p.sportId, dag: p.datum, gepland });
  return klaar(error);
}

export async function sportToevoegen(naamRuw: string): Promise<SportUitslag> {
  const naam = String(naamRuw).trim();
  if (!naam) return { fout: "Geef de sport een naam." };
  if (naam.length > 60) return { fout: "De naam is te lang (hoogstens 60 tekens)." };
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("sporten").insert({ gezin_id: gezin.id, naam, volgorde: 100 });
  if (error?.code === "23505") return { fout: "Die sport staat er al bij." };
  return klaar(error);
}

/** Wat er al met deze sport gelogd is, blijft tellen. */
export async function sportWissen(id: string): Promise<SportUitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("sporten").update({ gewist: true }).match({ gezin_id: gezin.id, id });
  return klaar(error);
}

export async function zetSportDoel(lidId: string, doel: number): Promise<SportUitslag> {
  if (!UUID.test(lidId) || !Number.isInteger(doel) || doel < 0 || doel > MAX_DOEL) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  // Eerst de voorbije weken afsluiten: die tellen nog met het oude doel.
  const { error: sluitFout } = await supabase.rpc("streak_afsluiten", { gezin: gezin.id });
  if (sluitFout) return MISLUKT;
  const { data, error } = await supabase.from("gezinsleden").update({ sport_doel: doel }).match({ gezin_id: gezin.id, id: lidId }).select("id");
  if (!error && !data.length) return { fout: "Alleen de beheerder kan het doel van iemand anders aanpassen." };
  return klaar(error);
}

/** Voor een beloning gaan. Een andere beloning kiezen begint de telling opnieuw. */
export async function beloningKiezen(id: string): Promise<SportUitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.rpc("beloning_kiezen", { gezin: gezin.id, beloning: id });
  return klaar(error);
}

const isWeken = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_WEKEN;

export async function beloningToevoegen(b: { emoji: string; naam: string; weken: number }): Promise<SportUitslag> {
  const naam = String(b.naam).trim();
  if (!naam) return { fout: "Geef de beloning een naam." };
  if (naam.length > 60) return { fout: "De naam is te lang (hoogstens 60 tekens)." };
  if (!isWeken(b.weken)) return { fout: `Kies 1 tot ${MAX_WEKEN} weken.` };
  const { supabase, gezin } = await eisGezin();
  const emoji = String(b.emoji).trim().slice(0, 16) || "⭐";
  const { error } = await supabase.from("beloningen").insert({ gezin_id: gezin.id, naam, emoji, weken: b.weken, volgorde: 100 });
  return klaar(error);
}

export async function zetBeloningWeken(id: string, weken: number): Promise<SportUitslag> {
  if (!UUID.test(id) || !isWeken(weken)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("beloningen").update({ weken }).match({ gezin_id: gezin.id, id });
  return klaar(error);
}

export async function beloningWissen(id: string): Promise<SportUitslag> {
  if (!UUID.test(id)) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("beloningen").delete().match({ gezin_id: gezin.id, id });
  if (error?.code === "23503") return { fout: "Daar gaan jullie nu voor. Kies eerst een andere beloning." };
  return klaar(error);
}

export async function zetMaxGemist(n: number): Promise<SportUitslag> {
  if (!Number.isInteger(n) || n < 0 || n > MAX_GEMIST) return MISLUKT;
  const { supabase, gezin } = await eisGezin();
  const { error } = await supabase.from("streaks").update({ max_gemist: n }).eq("gezin_id", gezin.id);
  return klaar(error);
}
