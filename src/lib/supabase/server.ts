// Supabase op de server (Server Components, Server Functions, Route Handlers).
// Maak per request een nieuwe client; hergebruik hem niet tussen requests.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseKey, supabaseUrl } from "./env";

// React geeft binnen één weergave hetzelfde antwoord terug voor twee gelijke GET-vragen. Dan zie je niet
// wat je er net tussenin bewaarde (bv. een aangevuld weekmenu). Met een eigen signal gebeurt dat niet.
const versFetch: typeof fetch = (input, init) => fetch(input, { ...init, signal: init?.signal ?? new AbortController().signal });

export async function createClient() {
  const cookieStore = await cookies();
  await io(); // supabase-js leest meteen de klok; dat mag pas tijdens een request.

  return createServerClient<Database>(supabaseUrl(), supabaseKey(), {
    global: { fetch: versFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // In een Server Component kan je geen cookies zetten. Dat is in orde:
          // de proxy (src/proxy.ts) ververst de sessie bij elk request.
        }
      },
    },
  });
}
