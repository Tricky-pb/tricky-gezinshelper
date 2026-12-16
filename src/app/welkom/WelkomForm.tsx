"use client";
// Onboarding: naam van het gezin en de gezinsleden (naam, kleur, wie ben jij).
import { useActionState, useState } from "react";
import { GEZINSKLEUREN } from "@/lib/gezin/kleuren";
import { MAX_LEDEN, type NieuwLid } from "@/lib/gezin/leden";
import { gezinMaken, type WelkomState } from "./actions";

type Rij = NieuwLid & { sleutel: number };

const begin: WelkomState = {};

export function WelkomForm({ standaardNaam }: { standaardNaam: string }) {
  const [state, action, bezig] = useActionState(gezinMaken, begin);
  const [volgende, setVolgende] = useState(2);
  const [rijen, setRijen] = useState<Rij[]>([
    { sleutel: 0, naam: standaardNaam, kleur: 0, ik: true },
    { sleutel: 1, naam: "", kleur: 1, ik: false },
  ]);

  const wijzig = (sleutel: number, deel: Partial<Rij>) =>
    setRijen((r) =>
      r.map((x) => (x.sleutel === sleutel ? { ...x, ...deel } : deel.ik ? { ...x, ik: false } : x)),
    );
  const voegToe = () => {
    setRijen((r) => [...r, { sleutel: volgende, naam: "", kleur: r.length % 4, ik: false }]);
    setVolgende((n) => n + 1);
  };
  const verwijder = (sleutel: number) =>
    setRijen((r) => {
      const rest = r.filter((x) => x.sleutel !== sleutel);
      return rest.some((x) => x.ik) || rest.length === 0 ? rest : rest.map((x, i) => (i === 0 ? { ...x, ik: true } : x));
    });

  const leden = rijen.map(({ naam, kleur, ik }) => ({ naam, kleur, ik }));

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="leden" value={JSON.stringify(leden)} />

      <section className="flex flex-col gap-2 rounded-3xl border border-line bg-card p-5">
        <label htmlFor="naam" className="font-bold">
          Naam van jullie gezin
        </label>
        <input
          id="naam"
          name="naam"
          required
          maxLength={80}
          placeholder="Gezin Peeters"
          className="min-h-11 rounded-xl border border-line bg-bg px-4 text-base outline-none focus:border-accent"
        />
      </section>

      <section className="flex flex-col gap-4 rounded-3xl border border-line bg-card p-5">
        <div>
          <h2 className="font-bold">Gezinsleden</h2>
          <p className="text-sm text-muted">
            Ook kinderen zonder e-mailadres. Van hen bewaren we alleen de naam en de kleur.
          </p>
        </div>

        <ul className="flex flex-col gap-4">
          {rijen.map((rij, i) => (
            <li key={rij.sleutel} className="flex flex-col gap-2 border-t border-line pt-4 first:border-0 first:pt-0">
              <div className="flex gap-2">
                <input
                  aria-label={`Naam van gezinslid ${i + 1}`}
                  value={rij.naam}
                  maxLength={40}
                  placeholder={i === 0 ? "Jouw naam" : "Naam"}
                  onChange={(e) => wijzig(rij.sleutel, { naam: e.target.value })}
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-bg px-4 text-base outline-none focus:border-accent"
                />
                {rijen.length > 1 && (
                  <button
                    type="button"
                    onClick={() => verwijder(rij.sleutel)}
                    aria-label={`Verwijder ${rij.naam || `gezinslid ${i + 1}`}`}
                    className="min-h-11 min-w-11 rounded-xl border border-line text-muted"
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {GEZINSKLEUREN.map((k, ki) => (
                  <button
                    key={k.naam}
                    type="button"
                    onClick={() => wijzig(rij.sleutel, { kleur: ki })}
                    aria-label={`Kleur ${k.naam}`}
                    aria-pressed={rij.kleur === ki}
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-full"
                  >
                    <span
                      className="block size-8 rounded-full"
                      style={{
                        background: k.fel,
                        outline: rij.kleur === ki ? `3px solid ${k.tekst}` : "none",
                        outlineOffset: 2,
                      }}
                    />
                  </button>
                ))}
                <label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="ik-keuze"
                    checked={rij.ik}
                    onChange={() => wijzig(rij.sleutel, { ik: true })}
                    className="size-5 accent-[var(--accent)]"
                  />
                  Dit ben ik
                </label>
              </div>
            </li>
          ))}
        </ul>

        {rijen.length < MAX_LEDEN && (
          <button
            type="button"
            onClick={voegToe}
            className="min-h-11 rounded-xl border border-dashed border-line font-bold text-accent"
          >
            + Gezinslid toevoegen
          </button>
        )}
      </section>

      {state.fout && (
        <p className="text-sm text-danger" role="alert">
          {state.fout}
        </p>
      )}

      <button
        type="submit"
        disabled={bezig}
        className="min-h-12 rounded-xl bg-accent px-4 text-lg font-bold text-on-accent disabled:opacity-60"
      >
        {bezig ? "Bezig…" : "Gezin maken"}
      </button>
    </form>
  );
}
