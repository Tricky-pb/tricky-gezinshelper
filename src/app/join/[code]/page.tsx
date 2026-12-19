// De uitnodigingslink /join/<code>. Zonder login stuurt de proxy je eerst naar /login en daarna terug.
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { knopKlasse } from "@/components/Button";
import { Card } from "@/components/Card";
import { Woordmerk } from "@/components/Woordmerk";
import { getMijnGezin } from "@/lib/gezin/server";
import { createClient } from "@/lib/supabase/server";
import { JoinForm } from "./JoinForm";

type Info = { naam: string; leden: { id: string; naam: string; kleur: number }[] } | null;

async function Inhoud({ params }: { params: PageProps<"/join/[code]">["params"] }) {
  const { code } = await params;
  const { userId, gezin } = await getMijnGezin();
  if (!userId) redirect(`/login?next=${encodeURIComponent(`/join/${code}`)}`);

  if (gezin) {
    return (
      <Card className="flex flex-col gap-4">
        <p>
          Je zit al in <strong>{gezin.naam}</strong>. Je kan maar in één gezin tegelijk zitten.
        </p>
        <Link href="/" className={knopKlasse()}>
          Naar mijn gezin
        </Link>
      </Card>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("gezin_info", { code });
  const info = data as Info;
  if (!info) {
    return (
      <Card className="flex flex-col gap-2" role="alert">
        <p className="font-bold">Deze uitnodiging werkt niet (meer).</p>
        <p className="text-muted">Vraag in jullie WhatsApp-groep een nieuwe link.</p>
      </Card>
    );
  }

  return (
    <>
      <div>
        <h1 className="text-3xl font-extrabold">Kom erbij in {info.naam}</h1>
        <p className="mt-2 text-muted">Kies wie je bent. Daarna zien jullie allemaal hetzelfde menu en dezelfde lijsten.</p>
      </div>
      <JoinForm code={code} leden={info.leden} />
    </>
  );
}

export default function JoinPage(props: PageProps<"/join/[code]">) {
  return (
    <main className="flex flex-col gap-6">
      <Woordmerk />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud params={props.params} />
      </Suspense>
    </main>
  );
}
