"use client";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Ring } from "@/components/Ring";
import { dagKort, dagnaam, plusDagen } from "@/lib/datum";
import { sportLoggen, sportToevoegen, sportWissen, zetSportDoel, type SportUitslag } from "@/lib/sport/acties";
import { gedaan, MAX_DOEL, weekTekst, type Sport as SportSoort, type SportLid, type SportLog } from "@/lib/sport/sport";

type Props = { leden: SportLid[]; sporten: SportSoort[]; logs: SportLog[]; ikId: string | null; week: string; vandaag: string };
type Stand = Pick<Props, "leden" | "sporten" | "logs">;
type Wijziging =
  | { soort: "log"; log: SportLog; aan: boolean }
  | { soort: "doel"; lidId: string; doel: number }
  | { soort: "sportWeg"; id: string };

const zelfde = (a: SportLog, b: SportLog) => a.lidId === b.lidId && a.sportId === b.sportId && a.datum === b.datum;

function pasToe(s: Stand, w: Wijziging): Stand {
  if (w.soort === "log") {
    const rest = s.logs.filter((l) => !zelfde(l, w.log));
    return { ...s, logs: w.aan ? [...rest, w.log] : rest };
  }
  if (w.soort === "doel") return { ...s, leden: s.leden.map((l) => (l.id === w.lidId ? { ...l, doel: w.doel } : l)) };
  return { ...s, sporten: s.sporten.filter((x) => x.id !== w.id) };
}

const rond = "grid size-11 place-items-center rounded-full border border-line bg-bg text-2xl font-bold disabled:opacity-40";

export function Sport({ leden: l0, sporten: s0, logs: g0, ikId, week, vandaag }: Props) {
  const [{ leden, sporten, logs }, toonAlvast] = useOptimistic({ leden: l0, sporten: s0, logs: g0 }, pasToe);
  const [lidId, setLidId] = useState(ikId ?? l0[0]?.id ?? "");
  const [gekozenDag, setGekozenDag] = useState<string | null>(null);
  const [beheer, setBeheer] = useState(false);
  const [fout, setFout] = useState("");
  const invoer = useRef<HTMLInputElement>(null);

  // Blijft de app openstaan tot na maandag, dan springt de dag mee naar vandaag.
  const dag = gekozenDag && gekozenDag >= week && gekozenDag <= vandaag ? gekozenDag : vandaag;
  const lid = leden.find((l) => l.id === lidId) ?? leden[0];
  const namen = leden.map((l) => l.naam);

  function doe(wijziging: Wijziging | null, actie: () => Promise<SportUitslag>) {
    setFout("");
    startTransition(async () => {
      if (wijziging) toonAlvast(wijziging);
      try {
        const uit = await actie();
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
    });
  }

  if (!lid) return null;
  return (
    <>
      <Card className="flex flex-col gap-3">
        <div role="group" aria-label="Kies een gezinslid" className="flex flex-wrap justify-around gap-2">
          {leden.map((l) => (
            <Ring key={l.id} naam={l.naam} kleur={l.kleur} gedaan={gedaan(logs, l.id)} doel={l.doel} gekozen={l.id === lid.id} onKies={() => setLidId(l.id)} />
          ))}
        </div>
        <p role="status" className="text-center font-bold">
          {weekTekst(leden, logs)}
        </p>
      </Card>
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}

      <Card className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <Avatar naam={lid.naam} kleur={lid.kleur} alleNamen={namen} size={34} decoratief />
          Wat deed {lid.naam}?
        </h2>
        <div role="group" aria-label="Dag" className="grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => plusDagen(week, i)).map((d) => {
            const n = logs.filter((l) => l.lidId === lid.id && l.datum === d).length;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === dag}
                aria-label={`${dagnaam(d)} ${Number(d.slice(8))}${n ? `, ${n} keer gesport` : ""}`}
                disabled={d > vandaag}
                onClick={() => setGekozenDag(d)}
                className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-2xl text-sm font-bold disabled:opacity-35 ${d === dag ? "bg-accent text-on-accent" : "bg-bg"}`}
              >
                {dagKort(d).slice(0, 2)}
                <span aria-hidden="true" className="text-base font-extrabold leading-tight">
                  {n ? "✓" : "·"}
                </span>
              </button>
            );
          })}
        </div>
        <ul className="flex flex-wrap gap-2">
          {sporten.map((s) => {
            const log = { lidId: lid.id, sportId: s.id, datum: dag };
            const aan = logs.some((l) => zelfde(l, log));
            return (
              <li key={s.id}>
                {beheer ? (
                  <button
                    type="button"
                    aria-label={`Verwijder ${s.naam}`}
                    onClick={() => doe({ soort: "sportWeg", id: s.id }, () => sportWissen(s.id))}
                    className="min-h-11 rounded-full border border-line bg-bg px-4 font-bold"
                  >
                    {s.naam} <span aria-hidden="true">✕</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-pressed={aan}
                    onClick={() => doe({ soort: "log", log, aan: !aan }, () => sportLoggen({ lidId: lid.id, sportId: s.id, datum: dag, gedaan: !aan }))}
                    className={`min-h-11 rounded-full border px-4 font-bold ${aan ? "border-transparent" : "border-line bg-bg"}`}
                    style={aan ? { background: `var(--lid-${lid.kleur % 4}-fel)`, color: "#14201a" } : undefined}
                  >
                    {aan && <span aria-hidden="true">✓ </span>}
                    {s.naam}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {beheer && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const naam = invoer.current!.value.trim();
              if (!naam) return;
              invoer.current!.value = "";
              doe(null, () => sportToevoegen(naam));
            }}
          >
            <input
              ref={invoer}
              maxLength={60}
              autoComplete="off"
              aria-label="Nieuwe sport"
              placeholder="Nieuwe sport"
              className="min-h-12 min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 text-base"
            />
            <Button type="submit">Voeg toe</Button>
          </form>
        )}
        <Button variant="tekst" aria-pressed={beheer} className="self-start text-sm" onClick={() => setBeheer(!beheer)}>
          {beheer ? "Klaar" : "Sporten aanpassen"}
        </Button>
      </Card>

      <details className="rounded-3xl border border-line bg-card px-5">
        <summary className="flex min-h-14 cursor-pointer items-center font-extrabold">🎯 Weekdoelen</summary>
        <p className="text-sm text-muted">Hoeveel keer per week wil iedereen sporten? Met 0 telt iemand niet mee voor de streak.</p>
        <ul className="flex flex-col gap-2 py-4">
          {leden.map((l) => (
            <li key={l.id} className="flex items-center gap-3 font-bold">
              <Avatar naam={l.naam} kleur={l.kleur} alleNamen={namen} size={34} decoratief />
              <span className="min-w-0 flex-1 truncate">{l.naam}</span>
              {l.magDoel && (
                <button type="button" aria-label={`Lager doel voor ${l.naam}`} disabled={l.doel <= 0} onClick={() => doe({ soort: "doel", lidId: l.id, doel: l.doel - 1 }, () => zetSportDoel(l.id, l.doel - 1))} className={rond}>
                  −
                </button>
              )}
              <output aria-label={`Weekdoel ${l.naam}`} className="w-6 text-center text-xl font-extrabold">
                {l.doel}
              </output>
              {l.magDoel && (
                <button type="button" aria-label={`Hoger doel voor ${l.naam}`} disabled={l.doel >= MAX_DOEL} onClick={() => doe({ soort: "doel", lidId: l.id, doel: l.doel + 1 }, () => zetSportDoel(l.id, l.doel + 1))} className={rond}>
                  +
                </button>
              )}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
