import type { MetadataRoute } from "next";

// Maakt de app installeerbaar ("Zet op beginscherm"). Iconen: public/icons en src/app/apple-icon.png.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tricky Gezinshelper",
    short_name: "Gezinshelper",
    description: "Eten, plannen, samen. Zonder gedoe.",
    lang: "nl",
    // De id blijft "/", anders ziet een gsm waar de app al op staat dit als een andere app.
    id: "/",
    start_url: "/vandaag",
    scope: "/",
    display: "standalone",
    background_color: "#FFF4E4",
    theme_color: "#FFF4E4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
