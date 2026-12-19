// Voorlopige startpagina: het gezin, zijn leden en uitnodigen. Het echte scherm Vandaag komt in stap 6.1.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Button, knopKlasse } from "@/components/Button";
import { Card } from "@/components/Card";
import { NavBar } from "@/components/NavBar";
import { ThemaKeuze } from "@/components/ThemaKeuze";
import { Uitnodigen } from "@/components/Uitnodigen";
import { Woordmerk } from "@/components/Woordmerk";
import { codeVernieuwen } from "@/lib/gezin/acties";
import { getMijnGezin } from "@/lib/gezin/server";
import { siteUrl } from "@/lib/site";
import { signOut } from "@/lib/supabase/auth";

async function Gezin() {
  const { userId, email, gezin, leden } = await getMijnGezin();
  if (!userId) redirect("/login");
  if (!gezin) redirect("/welkom");
  const ik = leden.find((l) => l.user_id === userId);
  const beheerder = ik?.rol === "beheerder";
  const joinUrl = `${await siteUrl()}/join/${gezin.uitnodigingscode}`;

  return (
    <>
      <Card>
        <h1 className="text-2xl font-extrabold">{gezin.naam}</h1>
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

      <Link href="/menu" className={knopKlasse()}>
        🍽️ Weekmenu
      </Link>
      <Link href="/winkellijst" className={knopKlasse("rand")}>
        🛒 Winkellijst
      </Link>

      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Nodig je gezin uit</h2>
          <p className="text-sm text-muted">
            Stuur de link in jullie WhatsApp-groep. Wie hem opent en inlogt, kiest wie hij is.
          </p>
        </div>
        <Uitnodigen gezinsnaam={gezin.naam} url={joinUrl} />
        {beheerder && (
          <form action={codeVernieuwen}>
            <input type="hidden" name="gezin" value={gezin.id} />
            <Button type="submit" variant="tekst" className="text-sm">
              Nieuwe link maken (de oude werkt dan niet meer)
            </Button>
          </form>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Thema</h2>
        <ThemaKeuze />
      </Card>

      <form action={signOut} className="flex items-center justify-between gap-3">
        <span className="truncate text-sm text-muted">Ingelogd als {email}</span>
        <Button type="submit" variant="rand">
          Uitloggen
        </Button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main className="flex flex-col gap-6 pb-24">
      <Woordmerk />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Gezin />
      </Suspense>
      <NavBar actief="/vandaag" />
    </main>
  );
}
