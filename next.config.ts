import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Welke versie er draait, zodat een open app merkt dat er een nieuwe is (src/components/NieuweVersie.tsx).
  env: { VERSIE: process.env.VERCEL_GIT_COMMIT_SHA ?? "lokaal" },
  cacheComponents: true,
  partialPrefetching: true,
  // Bij een weggevallen verbinding wachten navigaties en Server Actions, en gaan ze daarna vanzelf door.
  experimental: { useOffline: true },
  // De browser moet een nieuwe service worker altijd meteen zien.
  headers: async () => [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
