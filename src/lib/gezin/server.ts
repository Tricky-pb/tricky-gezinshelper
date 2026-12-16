// Wie is ingelogd, en in welk gezin zit die? Alleen op de server, binnen <Suspense>.
import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getLogin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  return { supabase, userId: claims?.sub ?? null, email: (claims?.email as string | undefined) ?? null };
}

/** Het gezin van de ingelogde gebruiker met alle leden, of null. */
export async function getMijnGezin() {
  const { supabase, userId, email } = await getLogin();
  if (!userId) return { userId: null, email: null, gezin: null, leden: [] };

  const { data: ik } = await supabase.from("gezinsleden").select("gezin_id").eq("user_id", userId).maybeSingle();
  if (!ik) return { userId, email, gezin: null, leden: [] };

  const [{ data: gezin }, { data: leden }] = await Promise.all([
    supabase.from("gezinnen").select("id, naam, uitnodigingscode").eq("id", ik.gezin_id).single(),
    supabase
      .from("gezinsleden")
      .select("id, naam, kleur, rol, user_id, volgorde")
      .eq("gezin_id", ik.gezin_id)
      .order("volgorde"),
  ]);
  return { userId, email, gezin, leden: leden ?? [] };
}
