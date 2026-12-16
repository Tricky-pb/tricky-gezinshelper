// Voorlopige startpagina: het gezin en zijn leden. Het echte scherm Vandaag komt in stap 6.1.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Woordmerk } from "@/components/Woordmerk";
import { gezinskleur } from "@/lib/gezin/kleuren";
import { getMijnGezin } from "@/lib/gezin/server";
import { signOut } from "@/lib/supabase/auth";

async function Gezin() {
  const { userId, email, gezin, leden } = await getMijnGezin();
  if (!userId) redirect("/login");
  if (!gezin) redirect("/welkom");

  return (
    <>
      <section className="rounded-3xl border border-line bg-card p-5">
        <h1 className="text-2xl font-extrabold">{gezin.naam}</h1>
        <ul className="mt-4 flex flex-col gap-3">
          {leden.map((lid) => {
            const k = gezinskleur(lid.kleur);
            return (
              <li key={lid.id} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-10 items-center justify-center rounded-full font-bold"
                  style={{ background: k.licht, color: k.tekst }}
                >
                  {lid.naam.slice(0, 1).toUpperCase()}
                </span>
                <span className="font-bold">{lid.naam}</span>
                <span className="text-sm text-muted">
                  {lid.user_id === userId ? "jij" : lid.user_id ? "heeft een account" : "zonder account"}
                  {lid.rol === "beheerder" ? " · beheerder" : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <p className="text-sm text-muted">Uitnodigen komt in de volgende stap.</p>
      <form action={signOut} className="flex items-center justify-between gap-3">
        <span className="truncate text-sm text-muted">Ingelogd als {email}</span>
        <button type="submit" className="min-h-11 rounded-xl border border-line px-4 font-bold">
          Uitloggen
        </button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main className="flex flex-col gap-6">
      <Woordmerk />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Gezin />
      </Suspense>
    </main>
  );
}
