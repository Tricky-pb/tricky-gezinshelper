import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Button, knopKlasse } from "@/components/Button";
import { Card } from "@/components/Card";
import { Kop } from "@/components/Kop";
import { NavBar } from "@/components/NavBar";
import { ThemaKeuze } from "@/components/ThemaKeuze";
import { Uitnodigen } from "@/components/Uitnodigen";
import { codeVernieuwen } from "@/lib/gezin/acties";
import { eisGezin, getMijnGezin } from "@/lib/gezin/server";
import { leesAantallen, uitlegVoorstel } from "@/lib/menu/menu";
import { getWeekmenu } from "@/lib/menu/server";
import { siteUrl } from "@/lib/site";
import { signOut } from "@/lib/supabase/auth";
import { NieuwVoorstel } from "../menu/NieuwVoorstel";
import { MenuInstellingen } from "./MenuInstellingen";

export const metadata: Metadata = { title: "Instellingen · Tricky Gezinshelper" };

async function Gezin() {
  const { userId, gezin, leden } = await getMijnGezin();
  if (!userId) redirect("/login");
  if (!gezin) redirect("/welkom");
  const beheerder = leden.some((l) => l.user_id === userId && l.rol === "beheerder");
  return (
    <>
      <Card>
        <h2 className="text-lg font-extrabold">{gezin.naam}</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {leden.map((lid) => (
            <li key={lid.id} className="flex items-center gap-3">
              <Avatar naam={lid.naam} kleur={lid.kleur} alleNamen={leden.map((l) => l.naam)} decoratief />
              <span className="font-bold">{lid.naam}</span>
              <span className="text-sm text-muted">
                {lid.user_id === userId ? "jij" : lid.user_id ? "heeft een account" : "zonder account"}
                {lid.rol === "beheerder" ? " · beheerder" : ""}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Nodig je gezin uit</h2>
          <p className="text-sm text-muted">Stuur de link in jullie WhatsApp-groep. Wie hem opent en inlogt, kiest wie hij is.</p>
        </div>
        <Uitnodigen gezinsnaam={gezin.naam} url={`${await siteUrl()}/join/${gezin.uitnodigingscode}`} />
        {beheerder && (
          <form action={codeVernieuwen}>
            <input type="hidden" name="gezin" value={gezin.id} />
            <Button type="submit" variant="tekst" className="text-sm">
              Nieuwe link maken (de oude werkt dan niet meer)
            </Button>
          </form>
        )}
      </Card>
    </>
  );
}

async function Menu() {
  const ctx = await eisGezin();
  const { dagen } = await getWeekmenu(ctx);
  return (
    <>
      <MenuInstellingen aantallen={leesAantallen(ctx.gezin.menu_aantallen)} glutenvrij={ctx.gezin.glutenvrij} />
      <p className="text-muted">Dit geldt voor het hele gezin, vanaf het volgende voorstel. Het menu van nu blijft staan tot je een nieuw voorstel maakt.</p>
      <NieuwVoorstel uitleg={uitlegVoorstel(dagen)} naarMenu />
    </>
  );
}

async function Login() {
  const { email } = await getMijnGezin();
  return (
    <form action={signOut} className="flex items-center justify-between gap-3">
      <span className="truncate text-sm text-muted">Ingelogd als {email}</span>
      <Button type="submit" variant="rand">
        Uitloggen
      </Button>
    </form>
  );
}

export default function InstellingenPage() {
  const laden = <p className="text-muted">Even laden…</p>;
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Instellingen" terug={{ href: "/vandaag", naam: "Vandaag" }} />
      <Suspense fallback={laden}>
        <Gezin />
      </Suspense>
      <section id="weekmenu" className="flex scroll-mt-4 flex-col gap-5">
        <h2 className="-mb-2 text-2xl font-extrabold">Weekmenu</h2>
        <Suspense fallback={laden}>
          <Menu />
        </Suspense>
      </section>
      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Gegevens uit de demo</h2>
        <p className="text-sm text-muted">Neem eigen gerechten, hartjes, taken en afspraken uit de oude demo over.</p>
        <Link href="/instellingen/overnemen" className={knopKlasse("rand")}>
          Overnemen
        </Link>
      </Card>
      <h2 className="-mb-2 text-2xl font-extrabold">Op dit toestel</h2>
      <Card className="flex flex-col gap-3">
        <h3 className="text-lg font-extrabold">Thema</h3>
        <ThemaKeuze />
      </Card>
      <Suspense fallback={null}>
        <Login />
      </Suspense>
      <NavBar actief="/vandaag" />
    </main>
  );
}
