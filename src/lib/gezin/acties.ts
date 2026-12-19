"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type JoinState = { fout?: string };

/** Koppelt de ingelogde gebruiker aan het gekozen gezinslid (of een nieuw lid). formData: code, lid. */
export async function gezinJoinen(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const code = String(formData.get("code") ?? "");
  const lid = String(formData.get("lid") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("gezin_joinen", lid && lid !== "nieuw" ? { code, gezinslid_id: lid } : { code });
  if (error) {
    if (error.message.includes("Je zit al in een gezin")) redirect("/");
    if (error.message.includes("heeft al een account")) {
      return { fout: "Iemand anders koos dit gezinslid net. Kies opnieuw." };
    }
    if (error.message.includes("Onbekende uitnodigingscode")) {
      return { fout: "Deze uitnodiging werkt niet meer. Vraag een nieuwe link." };
    }
    return { fout: "Erbij komen lukte niet. Probeer het opnieuw." };
  }
  redirect("/");
}

/** Nieuwe uitnodigingslink; de oude werkt dan niet meer. Alleen voor de beheerder. formData: gezin. */
export async function codeVernieuwen(formData: FormData) {
  const supabase = await createClient();
  await supabase.rpc("gezin_code_vernieuwen", { gezin: String(formData.get("gezin") ?? "") });
  revalidatePath("/instellingen");
}
