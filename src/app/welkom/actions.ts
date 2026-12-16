"use server";
import { redirect } from "next/navigation";
import { controleerGezin } from "@/lib/gezin/leden";
import { createClient } from "@/lib/supabase/server";

export type WelkomState = { fout?: string };

const BEKENDE_FOUTEN = ["Je zit al in een gezin", "Niet ingelogd", "Hoogstens 12 gezinsleden"];

export async function gezinMaken(_prev: WelkomState, formData: FormData): Promise<WelkomState> {
  let leden: unknown;
  try {
    leden = JSON.parse(String(formData.get("leden") ?? "[]"));
  } catch {
    return { fout: "Er ging iets mis met de gezinsleden. Probeer opnieuw." };
  }
  const controle = controleerGezin(String(formData.get("naam") ?? ""), leden);
  if (!controle.ok) return { fout: controle.fout };

  const supabase = await createClient();
  const { error } = await supabase.rpc("gezin_maken", { naam: controle.naam, leden: controle.leden });
  if (error) {
    if (error.message.includes("Je zit al in een gezin")) redirect("/");
    const bekend = BEKENDE_FOUTEN.find((f) => error.message.includes(f));
    return { fout: bekend ?? "Het gezin maken lukte niet. Probeer het opnieuw." };
  }
  redirect("/");
}
