import type { NextRequest } from "next/server";
import { authProxy } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return authProxy(request);
}

// Next.js wil config letterlijk in dit bestand. Niet voor statische bestanden, afbeeldingen en de service worker.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js$|versie$|offline.html$|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
