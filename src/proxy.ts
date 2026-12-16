import type { NextRequest } from "next/server";
import { authProxy } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return authProxy(request);
}

// Next.js wil config letterlijk in dit bestand. Niet voor statische bestanden en afbeeldingen.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|gerechten/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
