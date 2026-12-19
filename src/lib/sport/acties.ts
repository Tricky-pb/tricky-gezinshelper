"use server";
import { revalidatePath } from "next/cache";
import { isDatum, vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { maandagVan } from "@/lib/planning/taken";
import { MAX_DOEL } from "./sport";

/** `fout` is een zin voor op het scherm. */
export type SportUitslag = { fout?: string };

const MISLUKT: SportUitslag = { fout: "Dat lukte niet. Probeer het opnieuw." };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function klaar(error: unknown): SportUitslag {
  revalidatePath("/sport");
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
