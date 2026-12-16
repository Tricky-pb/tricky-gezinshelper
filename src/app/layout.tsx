import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Nunito_Sans } from "next/font/google";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF4E4" },
    { media: "(prefers-color-scheme: dark)", color: "#111722" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl" className={`${nunitoSans.variable} ${chakraPetch.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <div className="mx-auto flex min-h-screen w-full max-w-[520px] flex-col px-5 py-8">{children}</div>
      </body>
    </html>
  );
}
