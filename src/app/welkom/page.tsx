import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Woordmerk } from "@/components/Woordmerk";
import { getMijnGezin } from "@/lib/gezin/server";
import { WelkomForm } from "./WelkomForm";

async function Inhoud() {
  const { userId, email, gezin } = await getMijnGezin();
  if (!userId) redirect("/login?next=%2Fwelkom");
  if (gezin) redirect("/");
  const voornaam = email ? email.split("@")[0].split(/[._-]/)[0] : "";
  const standaardNaam = voornaam ? voornaam[0].toUpperCase() + voornaam.slice(1) : "";
  return <WelkomForm standaardNaam={standaardNaam} />;
}

export default function WelkomPage() {
  return (
    <main className="flex flex-col gap-6">
      <Woordmerk />
      <div>
        <h1 className="text-3xl font-extrabold">Welkom!</h1>
        <p className="mt-2 text-muted">
          Maak jullie gezin. Daarna nodig je de anderen uit met een link. Kreeg je zelf een uitnodiging? Open
          dan die link in plaats van hier een gezin te maken.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
    </main>
  );
}
