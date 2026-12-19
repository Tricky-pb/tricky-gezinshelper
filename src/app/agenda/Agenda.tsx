"use client";
import Image from "next/image";
import Link from "next/link";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { LedenFilter } from "@/components/Leden";
import { PlanRij } from "@/components/PlanRij";
import { PlusKnop } from "@/components/PlusKnop";
import { Sheet } from "@/components/Sheet";
import { SportIcoon } from "@/components/SportIcoon";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { dagKort, dagnaam, periode, plusDagen, weekdag } from "@/lib/datum";
import { activiteitKlaar, taakKlaar, type Uitslag } from "@/lib/planning/acties";
import { agendaDagen, uurTekst, type Activiteit, type EtenOpDag } from "@/lib/planning/agenda";
import { googleLink } from "@/lib/planning/google";
import type { Lid } from "@/lib/planning/server";
import { maandagVan, type Taak } from "@/lib/planning/taken";
import { SOORTEN } from "@/lib/gerechten/gerecht";
import { sportLoggen } from "@/lib/sport/acties";
import { sportInPeriode, zelfdeSport, type Sport, type SportLog, type SportPlan } from "@/lib/sport/sport";
import { agendaTekst } from "@/lib/whatsapp/tekst";
import { ActiviteitForm } from "./ActiviteitForm";

type Stand = { activiteiten: Activiteit[]; taken: Taak[]; logs: SportLog[] };
type Props = Stand & { leden: Lid[]; sporten: Sport[]; planning: SportPlan[]; eten: EtenOpDag[]; vandaag: string };
type Wijziging = { soort: "activiteit"; id: string; klaar: boolean } | { soort: "taak"; id: string; klaarWeek: string | null } | { soort: "sport"; log: SportLog; klaar: boolean };

const STIP = { leeg: "transparent", open: "#f28c28", klaar: "#1fa894" } as const;
const STIP_TEKST = { leeg: "niets gepland", open: "nog open", klaar: "alles klaar" } as const;
const pijl = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-xl font-bold disabled:opacity-40";

function EtenRij({ eten }: { eten: EtenOpDag }) {
  return (
    <Link
      href={`/gerechten/${eten.id}`}
      className="flex min-h-14 items-center gap-3 rounded-2xl px-2 py-1.5"
      style={{ background: `linear-gradient(160deg, var(--tegel-${eten.soort}-a), var(--tegel-${eten.soort}-b))`, color: `var(--tegel-${eten.soort}-tekst)` }}
    >
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full text-2xl" style={{ background: "var(--glas)" }}>
        {eten.foto ? <Image src={eten.foto} alt="" width={44} height={44} unoptimized className="size-full object-cover" /> : eten.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold [overflow-wrap:anywhere]">{eten.naam}</span>
        <span className="block text-sm opacity-90">
          {SOORTEN[eten.soort].naam}
          {eten.minuten ? ` · ${eten.minuten} min` : ""}
          {eten.glutenvrijAangepast ? " · glutenvrij aanpassen" : ""}
        </span>
      </span>
    </Link>
  );
}

export function Agenda({ activiteiten, taken, logs, leden, sporten, planning, eten, vandaag }: Props) {
  const [stand, toonAlvast] = useOptimistic({ activiteiten, taken, logs }, (oud: Stand, w: Wijziging): Stand => {
    if (w.soort === "activiteit") return { ...oud, activiteiten: oud.activiteiten.map((a) => (a.id === w.id ? { ...a, klaar: w.klaar } : a)) };
    if (w.soort === "taak") return { ...oud, taken: oud.taken.map((t) => (t.id === w.id ? { ...t, klaarWeek: w.klaarWeek } : t)) };
    const rest = oud.logs.filter((l) => !zelfdeSport(l, w.log));
    return { ...oud, logs: w.klaar ? [...rest, w.log] : rest };
  });
  /** Hoeveel weken verder dan vandaag (-1 = de voorbije week). */
  const [verder, setVerder] = useState(0);
  const [lid, setLid] = useState<string | null>(null);
  const [fout, setFout] = useState("");
  const [form, setForm] = useState<{ activiteit: Activiteit | null; datum: string; nr: number; open: boolean }>({ activiteit: null, datum: vandaag, nr: 0, open: false });
  const lijst = useRef<HTMLDivElement>(null);

  const start = plusDagen(vandaag, verder * 7);
  const dezeWeek = maandagVan(vandaag);
  const dagen = agendaDagen(start, stand.activiteiten, stand.taken, lid, vandaag, sportInPeriode(planning, stand.logs, sporten, leden, start, plusDagen(start, 6)), eten);

  const open = (activiteit: Activiteit | null, datum: string) => setForm((f) => ({ activiteit, datum, nr: f.nr + 1, open: true }));
  const sluit = () => setForm((f) => ({ ...f, open: false }));

  function vink(wijziging: Wijziging, actie: () => Promise<Uitslag>) {
    setFout("");
    startTransition(async () => {
      toonAlvast(wijziging);
      try {
        const uit = await actie();
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
    });
  }

  const dagTitel = (datum: string) => {
    const naam = `${dagKort(datum)[0]}${dagnaam(datum).slice(1)} ${Number(datum.slice(8))}`;
    return datum === vandaag ? `${naam} · vandaag` : datum === plusDagen(vandaag, 1) ? `${naam} · morgen` : naam;
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Een week terug" disabled={verder < 0} onClick={() => setVerder(verder - 1)} className={pijl}>
          <span aria-hidden="true">‹</span>
        </button>
        <p role="status" className="text-center font-bold">
          {periode(start, plusDagen(start, 6))}
          {verder !== 0 && (
            <button type="button" onClick={() => setVerder(0)} className="ml-2 min-h-11 px-2 text-accent underline underline-offset-4">
              Vandaag
            </button>
          )}
        </p>
        <button type="button" aria-label="Een week verder" onClick={() => setVerder(verder + 1)} className={pijl}>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 rounded-3xl border border-line bg-card p-1.5">
        {dagen.map((d) => (
          <button
            key={d.datum}
            type="button"
            aria-label={`${dagTitel(d.datum)}: ${STIP_TEKST[d.status]}`}
            onClick={() => lijst.current?.querySelector(`[data-dag="${d.datum}"]`)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
            className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl ${d.datum === vandaag ? "bg-accent text-on-accent" : ""}`}
          >
            <span className="text-xs font-bold">{dagKort(d.datum).slice(0, 2)}</span>
            <span className="text-lg font-extrabold leading-none">{Number(d.datum.slice(8))}</span>
            <span aria-hidden="true" className={`mt-0.5 size-2.5 rounded-full ${d.status !== "leeg" && d.datum === vandaag ? "ring-2 ring-card" : ""}`} style={{ background: STIP[d.status] }} />
          </button>
        ))}
      </div>

      <LedenFilter leden={leden} gekozen={lid} onKies={setLid} />
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}

      <div ref={lijst} className="flex flex-col gap-5">
        {dagen.map((d) => (
          <section key={d.datum} data-dag={d.datum} className={`scroll-mt-4 ${weekdag(d.datum) === 0 && d.datum !== start ? "border-t border-line pt-4" : ""}`}>
            <h2 className={`mb-2 font-extrabold ${d.datum === vandaag ? "text-accent" : ""}`}>{dagTitel(d.datum)}</h2>
            <div className="flex flex-col gap-2">
              {d.status === "leeg" ? (
                <button type="button" onClick={() => open(null, d.datum)} className="min-h-12 w-full rounded-2xl border border-dashed border-line px-4 text-left text-muted">
                  {d.eten ? "Verder niets gepland" : "Niets gepland"} <span aria-hidden="true">+</span>
                  <span className="sr-only">: voeg iets toe</span>
                </button>
              ) : (
                <ul className="flex flex-col gap-2">
                  {d.activiteiten.map((a) => (
                    <PlanRij
                      key={a.id}
                      titel={a.titel}
                      onder={uurTekst(a)}
                      klaar={a.klaar}
                      leden={leden}
                      wie={a.wie}
                      onVink={(klaar) => vink({ soort: "activiteit", id: a.id, klaar }, () => activiteitKlaar(a.id, klaar))}
                      onOpen={() => open(a, a.datum)}
                      actie={
                        <a
                          href={googleLink(a, leden.filter((l) => a.wie.includes(l.id)).map((l) => l.naam))}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Zet ${a.titel} in Google Agenda`}
                          className="grid size-11 shrink-0 place-items-center rounded-full"
                        >
                          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 11V8.5a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3V17a3 3 0 0 0 3 3h5M4 10h16M8.5 3.5v4M15.5 3.5v4M18 15v6M15 18h6" />
                          </svg>
                        </a>
                      }
                    />
                  ))}
                  {d.taken.map((t) => (
                    <PlanRij
                      key={t.id}
                      titel={t.titel}
                      onder="taak"
                      klaar={t.klaar}
                      leden={leden}
                      wie={t.wie}
                      onVink={
                        // Een herhalende taak afvinken telt alleen voor deze week.
                        t.herhalend && maandagVan(d.datum) !== dezeWeek
                          ? undefined
                          : (klaar) => vink({ soort: "taak", id: t.id, klaarWeek: klaar ? dezeWeek : null }, () => taakKlaar(t.id, klaar))
                      }
                    />
                  ))}
                  {d.sport.map(({ naam, klaar, ...s }) => (
                    <PlanRij
                      key={`${s.sportId}:${s.lidId}`}
                      titel={naam}
                      icoon={<SportIcoon naam={naam} />}
                      onder="sport"
                      klaar={klaar}
                      leden={leden}
                      wie={[s.lidId]}
                      onVink={
                        // Een voorbije week is afgesloten voor de streak, en een dag die nog komt kan niet gedaan zijn.
                        d.datum < dezeWeek || d.datum > vandaag
                          ? undefined
                          : (aan) => vink({ soort: "sport", log: s, klaar: aan }, () => sportLoggen({ ...s, gedaan: aan }))
                      }
                    />
                  ))}
                </ul>
              )}
              {d.eten && <EtenRij eten={d.eten} />}
            </div>
          </section>
        ))}
      </div>
      <WhatsAppKnop tekst={agendaTekst(dagen, leden, vandaag)}>Deel de weekplanning</WhatsAppKnop>
      <p className="text-sm text-muted">
        Met het kalendertje zet je een activiteit in Google Agenda. Een taak aanpassen doe je bij{" "}
        <Link href="/taken" className="font-bold underline underline-offset-4">
          Taken
        </Link>
        , sport plannen bij{" "}
        <Link href="/sport" className="font-bold underline underline-offset-4">
          Sport
        </Link>
        .
      </p>

      <PlusKnop label="Activiteit toevoegen" onClick={() => open(null, start)} />
      <Sheet open={form.open} titel={form.activiteit ? "Activiteit aanpassen" : "Nieuwe activiteit"} onSluit={sluit}>
        <ActiviteitForm
          key={form.nr}
          activiteit={form.activiteit}
          startDatum={form.datum}
          leden={leden}
          onKlaar={(datum) => {
            sluit();
            // Ga naar de week waarin de activiteit staat, anders lijkt ze verdwenen.
            if (datum && (datum < start || datum > plusDagen(start, 6))) {
              setVerder(Math.max(-1, Math.floor((Date.parse(datum) - Date.parse(vandaag)) / 604_800_000)));
            }
          }}
        />
      </Sheet>
    </>
  );
}
