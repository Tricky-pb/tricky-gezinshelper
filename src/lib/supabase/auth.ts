"use server";
// Server-acties voor inloggen met een magic link (of de code uit de mail) en uitloggen.
// De inlogpagina (stap 1.7) gebruikt ze met useActionState.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { veiligNext } from "./next-path";
import { createClient } from "./server";

export type LoginState = {
  status: "idle" | "sent" | "error";
  email?: string;
  message?: string;
};

/** Stuurt een mail met een inloglink en een code. formData: email, next (optioneel). */
export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = veiligNext(String(formData.get("next") ?? ""));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: "error", message: "Vul een geldig e-mailadres in." };
  }

  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    // Standaardmail van Supabase: de link gaat via Supabase terug naar hier met &code=… (PKCE,
    // alleen in dezelfde browser). Met eigen SMTP en supabase/templates komt er
    // &token_hash=…&type=email achter, en dat werkt in elke browser.
    options: { emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}` },
  });

  if (error) {
    if (error.status === 429) {
      return { status: "error", email, message: "Je vroeg net al een mail. Wacht een minuutje en probeer opnieuw." };
    }
    return { status: "error", email, message: "Dat lukte niet. Probeer het straks opnieuw." };
  }
  return {
    status: "sent",
    email,
    message: `Check je mail (${email}). Tik op de link, of typ de code uit de mail hieronder.`,
  };
}

/**
 * Logt in met de code uit de mail (handig in de app op het startscherm). formData: email, code, next.
 * De standaardmail van Supabase toont geen code; dat kan pas met eigen SMTP (supabase/templates).
 */
export async function verifyCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const token = String(formData.get("code") ?? "").replace(/\s/g, "");
  const next = veiligNext(String(formData.get("next") ?? ""));
  if (!email || !/^\d{6,10}$/.test(token)) {
    return { status: "sent", email, message: "Typ de code uit de mail." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    return { status: "sent", email, message: "Die code klopt niet of is verlopen. Vraag een nieuwe mail." };
  }
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
