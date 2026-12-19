// Voorbeeldpagina van de huisstijl (docs/APP.md). Open zonder login; toont alleen verzonnen gegevens.
import type { Metadata } from "next";
import { Avatar, AvatarStapel } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Logo } from "@/components/Logo";
import { ThemaKeuze } from "@/components/ThemaKeuze";
import { Tile } from "@/components/Tile";
import { Woordmerk } from "@/components/Woordmerk";
import type { Soort } from "@/lib/gerechten/gerecht";
import { GEZINSKLEUREN } from "@/lib/gezin/kleuren";
import { NavVoorbeeld, SheetVoorbeeld } from "./Voorbeelden";

export const metadata: Metadata = { title: "Huisstijl · Tricky Gezinshelper", robots: { index: false } };

const KLEUREN = ["bg", "card", "ink", "muted", "line", "accent", "on-accent", "danger"];
const SOORTEN: { soort: Soort; naam: string }[] = [
  { soort: "vis", naam: "Vis" },
  { soort: "veg", naam: "Vegetarisch" },
  { soort: "kip", naam: "Kip" },
  { soort: "vlees", naam: "Vlees" },
  { soort: "friet", naam: "Friet" },
];
const LEDEN = ["An", "Bram", "Cleo", "Daan"].map((naam, kleur) => ({ naam, kleur }));

export default function StijlPage() {
  return (
    <main className="flex flex-col gap-6 pb-24">
      <Woordmerk />
      <h1 className="text-3xl font-extrabold">Huisstijl</h1>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Thema</h2>
        <ThemaKeuze />
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-extrabold">Logo en letters</h2>
        <div className="flex items-end gap-4">
          <Logo size={96} />
          <Logo size={48} />
          <Logo size={28} />
        </div>
        <p className="font-display text-2xl font-bold text-accent">Chakra Petch 700</p>
        <p>
          Nunito Sans voor alles. <strong>Vet voor wat telt</strong>, <span className="text-muted">gedempt voor uitleg</span>.
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-extrabold">Kleuren</h2>
        <ul className="mt-4 grid grid-cols-4 gap-3">
          {KLEUREN.map((k) => (
            <li key={k} className="text-center text-xs text-muted">
              <span className="mb-1 block h-12 rounded-xl border border-line" style={{ background: `var(--${k})` }} />
              {k}
            </li>
          ))}
        </ul>
        <ul className="mt-5 flex flex-wrap gap-2">
          {SOORTEN.map(({ soort, naam }) => (
            <li
              key={soort}
              className="rounded-full px-4 py-2 text-sm font-bold"
              style={{ background: `var(--${soort})`, color: `var(--${soort}-tekst)` }}
            >
              {naam}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="text-lg font-extrabold">Gezinsleden</h2>
        <ul className="mt-4 flex flex-col gap-2">
          {LEDEN.map((l) => (
            <li
              key={l.naam}
              className="flex items-center gap-3 rounded-2xl p-2 font-bold"
              style={{ background: `var(--lid-${l.kleur})`, color: `var(--lid-${l.kleur}-tekst)` }}
            >
              <Avatar {...l} decoratief />
              {l.naam}
              <span className="ml-auto pr-2 text-sm">{GEZINSKLEUREN[l.kleur].naam}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center gap-3">
          <AvatarStapel leden={LEDEN} />
          <span className="text-sm text-muted">Samen</span>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Knoppen</h2>
        <Button>Gezin maken</Button>
        <Button variant="rand">Uitloggen</Button>
        <Button variant="tekst">Nieuwe link maken</Button>
        <Button disabled>Bezig…</Button>
      </Card>

      <section>
        <h2 className="mb-4 text-lg font-extrabold">Tegels</h2>
        <div className="grid grid-cols-2 gap-3">
          <Tile soort="vis" emoji="🐟" label="Ma 15" titel="Zalm met prei" groot>
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-extrabold text-on-accent">Vandaag</span>
          </Tile>
          <Tile soort="veg" emoji="🥦" label="Di 16" titel="Groentecurry met rijst" />
          <Tile soort="kip" emoji="🍗" label="Wo 17" titel="Kip met appelmoes" />
          <Tile soort="vlees" emoji="🥩" label="Do 18" titel="Stoofvlees" />
          <Tile soort="friet" emoji="🍟" label="Vr 19" titel="Frietdag" />
        </div>
      </section>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Paneel en onderbalk</h2>
        <SheetVoorbeeld />
        <p className="text-sm text-muted">De onderbalk zweeft onderaan. Tik op een knop om hem actief te maken.</p>
      </Card>
      <NavVoorbeeld />
    </main>
  );
}
