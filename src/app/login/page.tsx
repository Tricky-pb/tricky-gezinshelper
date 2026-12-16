import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Woordmerk } from "@/components/Woordmerk";
import { getLogin } from "@/lib/gezin/server";
import { veiligNext } from "@/lib/supabase/next-path";
import { LoginForm } from "./LoginForm";

async function Formulier({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = veiligNext(typeof sp.next === "string" ? sp.next : null);
  const { userId } = await getLogin();
  if (userId) redirect(next);
  return (
    <>
      {next.startsWith("/join/") && (
        <p className="rounded-2xl bg-card p-4 font-bold">Log in om bij je gezin te komen. Daarna kies je wie je bent.</p>
      )}
      <LoginForm next={next} linkFout={sp.fout === "link"} />
    </>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col justify-center gap-8">
      <Woordmerk />
      <div>
        <h1 className="text-3xl font-extrabold">Inloggen</h1>
        <p className="mt-2 text-muted">Geen wachtwoord: je krijgt een link in je mailbox.</p>
      </div>
      <Suspense>
        <Formulier searchParams={props.searchParams} />
      </Suspense>
      <p className="text-sm text-muted">
        Kreeg je een uitnodiging van je gezin? Open dan eerst de link uit die uitnodiging.
      </p>
    </main>
  );
}
