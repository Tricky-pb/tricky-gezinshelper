// Ververst de login-sessie bij elk request en stuurt wie niet ingelogd is naar /login.
// Wordt gebruikt in src/proxy.ts (Next.js 16: proxy in plaats van middleware).
// Controleer de login ook altijd in Server Functions en Route Handlers zelf:
// de proxy alleen is geen beveiliging (zie node_modules/next/dist/docs, proxy.md).
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";
import { supabaseKey, supabaseUrl } from "./env";

/**
 * Paden die je zonder login mag openen.
 * "/" blijft open tot de inlogpagina en de onboarding er zijn (stap 1.6 en 1.7).
 */
export const PUBLIC_PATHS = ["/", "/login", "/auth", "/stijl"];

export function isPublicPath(path: string): boolean {
  return PUBLIC_PATHS.some((p) => path === p || (p !== "/" && path.startsWith(`${p}/`)));
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Niets tussen createServerClient en getClaims zetten: dit ververst het token.
  const { data } = await supabase.auth.getClaims();

  return { response, user: data?.claims ?? null };
}

export async function authProxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const path = request.nextUrl.pathname;

  if (!user && !isPublicPath(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Na het inloggen terug naar waar je was (bv. /join/<code>).
    url.search = "";
    url.searchParams.set("next", path);
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}
