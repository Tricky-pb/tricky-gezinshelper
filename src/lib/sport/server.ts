// Sport lezen op de server. Alleen binnen <Suspense>.
import "server-only";
import { plusDagen } from "@/lib/datum";
import type { eisGezin } from "@/lib/gezin/server";
import type { Sport, SportLid, SportLog, SportPlan } from "./sport";
import type { Beloning, Streak } from "./streak";

type Context = Awaited<ReturnType<typeof eisGezin>>;

/** Het sportdoel mag je van jezelf aanpassen; de beheerder van iedereen (RLS op gezinsleden). */
export async function getSportLeden({ supabase, gezin, userId }: Context): Promise<{ leden: SportLid[]; ikId: string | null }> {
  const { data, error } = await supabase.from("gezinsleden").select("id, naam, kleur, sport_doel, rol, user_id").eq("gezin_id", gezin.id).order("volgorde");
  if (error) throw error;
  const ik = data.find((l) => l.user_id === userId);
  const beheerder = ik?.rol === "beheerder";
  return {
    ikId: ik?.id ?? null,
    leden: data.map((l) => ({ id: l.id, naam: l.naam, kleur: l.kleur, doel: l.sport_doel, magDoel: beheerder || l.user_id === userId, account: l.user_id !== null })),
  };
}

export async function getSporten({ supabase, gezin }: Context): Promise<Sport[]> {
  const { data, error } = await supabase.from("sporten").select("id, naam").eq("gezin_id", gezin.id).eq("gewist", false).order("volgorde").order("created_at");
  if (error) throw error;
  return data;
}

/** Wat er gesport is van `van` tot en met `tot`; zonder `tot` een week lang. */
export async function getSportLogs({ supabase, gezin }: Context, van: string, tot: string = plusDagen(van, 6)): Promise<SportLog[]> {
  const { data, error } = await supabase
    .from("sport_logs")
    .select("gezinslid_id, sport_id, datum")
    .eq("gezin_id", gezin.id)
    .eq("gewist", false)
    .gte("datum", van)
    .lte("datum", tot);
  if (error) throw error;
  return data.map((l) => ({ lidId: l.gezinslid_id, sportId: l.sport_id, datum: l.datum }));
}

/** Geplande sport van `van` tot en met `tot`. */
export async function getSportPlanning({ supabase, gezin }: Context, van: string, tot: string): Promise<SportPlan[]> {
  const { data, error } = await supabase
    .from("sport_planning")
    .select("gezinslid_id, sport_id, datum")
    .eq("gezin_id", gezin.id)
    .eq("gewist", false)
    .gte("datum", van)
    .lte("datum", tot);
  if (error) throw error;
  return data.map((p) => ({ lidId: p.gezinslid_id, sportId: p.sport_id, datum: p.datum }));
}

/** De streak van het gezin, zonder de lopende week (zie streakMetWeek). Sluit eerst de voorbije weken af als dat nog niet gebeurd is. */
export async function getStreak({ supabase, gezin }: Context, week: string): Promise<{ streak: Streak; beloningen: Beloning[] }> {
  const lees = async () => {
    const { data, error } = await supabase.from("streaks").select("*").eq("gezin_id", gezin.id).single();
    if (error) throw error;
    return data;
  };
  let s = await lees();
  if ((s.startweek ?? plusDagen(s.laatste_week, 7)) < week) {
    const { error } = await supabase.rpc("streak_afsluiten", { gezin: gezin.id });
    if (error) throw error;
    s = await lees();
  }
  const { data: beloningen, error } = await supabase.from("beloningen").select("id, emoji, naam, weken").eq("gezin_id", gezin.id).order("volgorde").order("created_at");
  if (error) throw error;
  const zoek = (id: string | null) => beloningen.find((b) => b.id === id) ?? null;
  return {
    beloningen,
    streak: {
      beloning: zoek(s.beloning_id),
      gewonnen: zoek(s.gewonnen_id),
      goed: s.goed,
      gemist: s.gemist,
      maxGemist: s.max_gemist,
      reeks: s.reeks,
      beste: s.beste,
      laatsteWeek: s.laatste_week,
      startWeek: s.startweek,
      dezeWeek: false,
      bericht: s.bericht,
    },
  };
}
