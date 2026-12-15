// De publieke Supabase-gegevens. Ze staan in .env.local (lokaal) en in de
// Environment Variables van het Vercel-project.
// Gebruik hier nooit de service_role- of secret-sleutel: die mag niet in de browser.
// Lees ze letterlijk als process.env.NEXT_PUBLIC_…, anders zet Next.js ze niet in de browsercode.

export function supabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL ontbreekt in .env.local");
  return url;
}

export function supabaseKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ontbreekt in .env.local");
  return key;
}
