"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { nieuwVoorstel } from "@/lib/menu/acties";

/** Knop met uitleg eronder: "vervangt alle 7" of "5 nieuwe, 2 blijven staan". */
export function NieuwVoorstel({ uitleg, naarMenu = false }: { uitleg: string; naarMenu?: boolean }) {
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");
  const router = useRouter();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={bezig}
        onClick={() => {
          setFout("");
          start(async () => {
            try {
              const uit = await nieuwVoorstel();
              if (uit.fout) setFout(uit.fout);
              else if (naarMenu) router.push("/menu");
            } catch {
              setFout("Geen verbinding. Probeer het opnieuw.");
            }
          });
        }}
        className="flex min-h-14 w-full flex-col items-center justify-center rounded-2xl bg-accent px-4 py-2 text-on-accent disabled:opacity-60"
      >
        <span className="font-extrabold">🔀 {bezig ? "Bezig…" : "Nieuw voorstel"}</span>
        <span className="text-sm">{uitleg}</span>
      </button>
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}
    </div>
  );
}
