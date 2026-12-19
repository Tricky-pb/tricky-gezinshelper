"use client";
import { startTransition, useOptimistic, useState } from "react";
import { LedenFilter } from "@/components/Leden";
import { PlanRij } from "@/components/PlanRij";
import { PlusKnop } from "@/components/PlusKnop";
import { Sheet } from "@/components/Sheet";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { dagnaam, periode, plusDagen } from "@/lib/datum";
import { taakKlaar } from "@/lib/planning/acties";
import type { Lid } from "@/lib/planning/server";
import { isVoor, takenInWeek, type Taak, type TaakInWeek } from "@/lib/planning/taken";
import { takenTekst } from "@/lib/whatsapp/tekst";
import { TaakForm } from "./TaakForm";

type Props = { taken: Taak[]; leden: Lid[]; sjablonen: { id: string; titel: string }[]; vandaag: string; dezeWeek: string };

const dagTitel = (datum: string) => {
  const naam = dagnaam(datum);
  return `${naam[0].toUpperCase()}${naam.slice(1)} ${Number(datum.slice(8))}`;
};

export function Taken({ taken: opgeslagen, leden, sjablonen, vandaag, dezeWeek }: Props) {
  const [taken, toonAlvast] = useOptimistic(opgeslagen, (oud: Taak[], w: { id: string; klaarWeek: string | null }) =>
    oud.map((t) => (t.id === w.id ? { ...t, klaarWeek: w.klaarWeek } : t)),
  );
  const [volgende, setVolgende] = useState(false);
  const [lid, setLid] = useState<string | null>(null);
  const [fout, setFout] = useState("");
  /** Het formulier: een taak, of "nieuw". `nr` geeft elk openen een vers formulier. */
  const [form, setForm] = useState<{ taak: TaakInWeek | null; nr: number; open: boolean }>({ taak: null, nr: 0, open: false });

  const week = volgende ? plusDagen(dezeWeek, 7) : dezeWeek;
  const lijst = takenInWeek(taken, week, dezeWeek).filter((t) => isVoor(t.wie, lid));
  const gedaan = lijst.filter((t) => t.klaar).length;
  const groepen = [
    { titel: "Nog van vorige week", nu: false, taken: lijst.filter((t) => t.teLaat) },
    ...Array.from({ length: 7 }, (_, i) => plusDagen(week, i)).map((d) => ({
      titel: dagTitel(d) + (d === vandaag ? " · vandaag" : ""),
      nu: d === vandaag,
      taken: lijst.filter((t) => !t.teLaat && t.datum === d),
    })),
  ].filter((g) => g.taken.length);

  const open = (taak: TaakInWeek | null) => setForm((f) => ({ taak, nr: f.nr + 1, open: true }));
  const sluit = () => setForm((f) => ({ ...f, open: false }));

  function vink(t: TaakInWeek, klaar: boolean) {
    setFout("");
    startTransition(async () => {
      toonAlvast({ id: t.id, klaarWeek: klaar ? dezeWeek : null });
      try {
        const uit = await taakKlaar(t.id, klaar);
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
    });
  }

  return (
    <>
      <div role="group" aria-label="Week" className="grid grid-cols-2 gap-2">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={volgende === v}
            onClick={() => setVolgende(v)}
            className={`min-h-11 rounded-2xl border font-bold ${volgende === v ? "border-accent bg-accent text-on-accent" : "border-line bg-card"}`}
          >
            {v ? "Volgende week" : "Deze week"}
          </button>
        ))}
      </div>
      <LedenFilter leden={leden} gekozen={lid} onKies={setLid} />
      <p role="status" className="text-muted">
        {periode(week, plusDagen(week, 6))} · {lijst.length ? `${gedaan} van ${lijst.length} klaar` : "geen taken"}
      </p>
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}

      {groepen.map((g) => (
        <section key={g.titel}>
          <h2 className={`mb-2 font-extrabold ${g.nu ? "text-accent" : ""}`}>{g.titel}</h2>
          <ul className="flex flex-col gap-2">
            {g.taken.map((t) => (
              <PlanRij
                key={t.id}
                titel={t.titel}
                onder={t.teLaat ? dagTitel(t.datum) : t.herhalend ? "↻ elke week" : undefined}
                klaar={t.klaar}
                leden={leden}
                wie={t.wie}
                // Een herhalende taak van volgende week kan je nog niet afvinken.
                onVink={t.herhalend && volgende ? undefined : (klaar) => vink(t, klaar)}
                onOpen={() => open(t)}
              />
            ))}
          </ul>
        </section>
      ))}
      {!groepen.length && <p className="rounded-3xl border border-line bg-card p-5">Nog niets gepland. Tik op de plusknop om een taak toe te voegen.</p>}

      {lijst.length > 0 && <WhatsAppKnop tekst={takenTekst(lijst, leden, week, vandaag)}>Deel de taken</WhatsAppKnop>}

      <PlusKnop label="Taak toevoegen" onClick={() => open(null)} />
      <Sheet open={form.open} titel={form.taak ? "Taak aanpassen" : "Nieuwe taak"} onSluit={sluit}>
        <TaakForm
          key={form.nr}
          taak={form.taak}
          week={week}
          startDatum={volgende ? week : vandaag}
          leden={leden}
          sjablonen={sjablonen}
          onKlaar={sluit}
        />
      </Sheet>
    </>
  );
}
