"use client";
// Kies wie je bent in het gezin, of kom erbij als nieuw lid.
import { useActionState, useState } from "react";
import { gezinJoinen, type JoinState } from "@/lib/gezin/acties";
import { gezinskleur } from "@/lib/gezin/kleuren";

type Lid = { id: string; naam: string; kleur: number };
const begin: JoinState = {};

export function JoinForm({ code, leden }: { code: string; leden: Lid[] }) {
  const [state, action, bezig] = useActionState(gezinJoinen, begin);
  const [keuze, setKeuze] = useState<string>(leden.length ? "" : "nieuw");

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="code" value={code} />
      <fieldset className="flex flex-col gap-2 rounded-3xl border border-line bg-card p-5">
        <legend className="mb-2 font-bold">Wie ben jij?</legend>
        {leden.map((lid) => {
          const k = gezinskleur(lid.kleur);
          return (
            <label
              key={lid.id}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3"
              style={{ borderColor: keuze === lid.id ? k.fel : "var(--line)" }}
            >
              <input
                type="radio"
                name="lid"
                value={lid.id}
                checked={keuze === lid.id}
                onChange={() => setKeuze(lid.id)}
                className="size-5 accent-[var(--accent)]"
              />
              <span
                aria-hidden
                className="flex size-9 items-center justify-center rounded-full font-bold"
                style={{ background: k.licht, color: k.tekst }}
              >
                {lid.naam.slice(0, 1).toUpperCase()}
              </span>
              <span className="font-bold">{lid.naam}</span>
            </label>
          );
        })}
        <label
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3"
          style={{ borderColor: keuze === "nieuw" ? "var(--accent)" : "var(--line)" }}
        >
          <input
            type="radio"
            name="lid"
            value="nieuw"
            checked={keuze === "nieuw"}
            onChange={() => setKeuze("nieuw")}
            className="size-5 accent-[var(--accent)]"
          />
          <span>{leden.length ? "Ik sta er niet bij" : "Kom erbij als nieuw gezinslid"}</span>
        </label>
      </fieldset>
      {state.fout && (
        <p className="text-sm text-danger" role="alert">
          {state.fout}
        </p>
      )}
      <button
        type="submit"
        disabled={bezig || !keuze}
        className="min-h-12 rounded-xl bg-accent px-4 text-lg font-bold text-on-accent disabled:opacity-60"
      >
        {bezig ? "Bezig…" : "Kom erbij"}
      </button>
    </form>
  );
}
