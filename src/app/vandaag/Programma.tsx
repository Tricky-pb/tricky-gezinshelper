"use client";
// De agenda, de geplande sport en de taken van vandaag, om meteen af te vinken.
import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { PlanRij } from "@/components/PlanRij";
import { SportIcoon } from "@/components/SportIcoon";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { activiteitKlaar, taakKlaar, type Uitslag } from "@/lib/planning/acties";
import { agendaDagen, uurTekst, type Activiteit } from "@/lib/planning/agenda";
import type { Lid } from "@/lib/planning/server";
import { maandagVan, openVanEerder, type Taak } from "@/lib/planning/taken";
import { sportLoggen } from "@/lib/sport/acties";
import type { SportOpDag } from "@/lib/sport/sport";
import type { Streak } from "@/lib/sport/streak";
import { vandaagTekst, type EtenVandaag } from "@/lib/whatsapp/tekst";

type Stand = { activiteiten: Activiteit[]; taken: Taak[]; sport: SportOpDag[] };

const sportId = (s: SportOpDag) => `${s.sportId}:${s.lidId}`;
type Props = Stand & { leden: Lid[]; vandaag: string; eten: EtenVandaag | null; streak: Streak };

export function Programma({ activiteiten, taken, sport, leden, vandaag, eten, streak }: Props) {
  const [stand, toonAlvast] = useOptimistic({ activiteiten, taken, sport }, (oud: Stand, w: { id: string; klaar: boolean }): Stand => ({
    activiteiten: oud.activiteiten.map((a) => (a.id === w.id ? { ...a, klaar: w.klaar } : a)),
    taken: oud.taken.map((t) => (t.id === w.id ? { ...t, klaarWeek: w.klaar ? maandagVan(vandaag) : null } : t)),
    sport: oud.sport.map((s) => (sportId(s) === w.id ? { ...s, klaar: w.klaar } : s)),
  }));
  const [fout, setFout] = useState("");
  const dag = agendaDagen(vandaag, stand.activiteiten, stand.taken, null, vandaag)[0];
  const eerder = openVanEerder(stand.taken, vandaag);

  function vink(id: string, klaar: boolean, actie: (id: string, klaar: boolean) => Promise<Uitslag>) {
    setFout("");
    startTransition(async () => {
      toonAlvast({ id, klaar });
      try {
        const uit = await actie(id, klaar);
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
    });
  }

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Vandaag te doen</h2>
        <WhatsAppKnop tekst={vandaagTekst(dag, eten, leden, stand.sport, streak)} label="Deel vandaag via WhatsApp" />
      </div>
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}
      {dag.status === "leeg" && !stand.sport.length ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-muted">Niets gepland voor vandaag.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {dag.activiteiten.map((a) => (
            <PlanRij key={a.id} titel={a.titel} onder={uurTekst(a)} klaar={a.klaar} leden={leden} wie={a.wie} onVink={(klaar) => vink(a.id, klaar, activiteitKlaar)} />
          ))}
          {stand.sport.map((s) => (
            <PlanRij
              key={sportId(s)}
              titel={s.naam}
              icoon={<SportIcoon naam={s.naam} />}
              onder="sport"
              klaar={s.klaar}
              leden={leden}
              wie={[s.lidId]}
              onVink={(klaar) => vink(sportId(s), klaar, () => sportLoggen({ lidId: s.lidId, sportId: s.sportId, datum: s.datum, gedaan: klaar }))}
            />
          ))}
          {dag.taken.map((t) => (
            <PlanRij key={t.id} titel={t.titel} onder="taak" klaar={t.klaar} leden={leden} wie={t.wie} onVink={(klaar) => vink(t.id, klaar, taakKlaar)} />
          ))}
        </ul>
      )}
      {eerder > 0 && (
        <Link href="/taken" className="inline-flex min-h-11 items-center self-start font-bold text-accent underline underline-offset-4">
          Nog {eerder} {eerder === 1 ? "taak" : "taken"} open van eerder
        </Link>
      )}
    </section>
  );
}
