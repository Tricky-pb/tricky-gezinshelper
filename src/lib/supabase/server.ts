// Supabase op de server (Server Components, Server Functions, Route Handlers).
// Maak per request een nieuwe client; hergebruik hem niet tussen requests.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseKey, supabaseUrl } from "./env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabaseKey(), {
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
