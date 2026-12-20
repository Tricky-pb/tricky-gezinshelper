import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Nunito_Sans } from "next/font/google";
import { Suspense } from "react";
import { NieuweVersie } from "@/components/NieuweVersie";
import { Verbinding } from "@/components/Verbinding";
import { THEMA_SCRIPT } from "@/lib/thema";
import "./globals.css";

const nunitoSans = Nunito_Sans({ variable: "--font-nunito-sans", subsets: ["latin"] });
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Tricky Gezinshelper",
  description: "Eten, plannen, samen. Zonder gedoe.",
  applicationName: "Gezinshelper",
  appleWebApp: { capable: true, title: "Gezinshelper", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF4E4" },
    { media: "(prefers-color-scheme: dark)", color: "#111722" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="nl"
      className={`${nunitoSans.variable} ${chakraPetch.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Zet het gekozen thema vóór de eerste weergave, zodat het scherm niet flitst. */}
        <script dangerouslySetInnerHTML={{ __html: THEMA_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans">
        <Verbinding />
        <Suspense>
          <NieuweVersie />
        </Suspense>
        <div className="mx-auto flex min-h-screen w-full max-w-[520px] flex-col px-5 py-8">{children}</div>
      </body>
    </html>
  );
}
