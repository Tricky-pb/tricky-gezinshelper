"use client";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { PlanRij } from "@/components/PlanRij";
import { SportIcoon } from "@/components/SportIcoon";
import { Ring } from "@/components/Ring";
import { dagKort, dagLang, dagnaam, plusDagen } from "@/lib/datum";
import { sportLoggen, sportPlannen, sportToevoegen, sportWissen, zetSportDoel, type SportUitslag } from "@/lib/sport/acties";
import { dagBolletjes, gedaan, geplandOpDag, MAX_DOEL, ringRijen, weekTekst, zelfdeSport, type Sport as SportSoort, type SportLid, type SportLog, type SportPlan } from "@/lib/sport/sport";

type Props = { leden: SportLid[]; sporten: SportSoort[]; logs: SportLog[]; planning: SportPlan[]; ikId: string | null; week: string; vandaag: string };
type Stand = Pick<Props, "leden" | "sporten" | "logs" | "planning">;
type Wijziging =
  | { soort: "log"; log: SportLog; aan: boolean }
  | { soort: "plan"; plannen: SportPlan[]; aan: boolean }
  | { soort: "doel"; lidId: string; doel: number }
  | { soort: "sportWeg"; id: string };

function pasToe(s: Stand, w: Wijziging): Stand {
  if (w.soort === "log") {
    const rest = s.logs.filter((l) => !zelfdeSport(l, w.log));
    return { ...s, logs: w.aan ? [...rest, w.log] : rest };
  }
  if (w.soort === "plan") {
    const rest = s.planning.filter((p) => !w.plannen.some((q) => zelfdeSport(p, q)));
    return { ...s, planning: w.aan ? [...rest, ...w.plannen] : rest };
  }
  if (w.soort === "doel") return { ...s, leden: s.leden.map((l) => (l.id === w.lidId ? { ...l, doel: w.doel } : l)) };
  return { ...s, sporten: s.sporten.filter((x) => x.id !== w.id) };
}

const rond = "grid size-11 place-items-center rounded-full border border-line bg-bg text-2xl font-bold disabled:opacity-40";

const keuze = (aan: boolean) => `min-h-11 rounded-2xl border-2 bg-bg px-2 font-bold ${aan ? "border-accent" : "border-line"}`;

export function Sport({ leden: l0, sporten: s0, logs: g0, planning: p0, ikId, week, vandaag }: Props) {
  const [{ leden, sporten, logs, planning: allePlannen }, toonAlvast] = useOptimistic({ leden: l0, sporten: s0, logs: g0, planning: p0 }, pasToe);
  const [lidId, setLidId] = useState(ikId ?? l0[0]?.id ?? "");
  const [gekozenDag, setGekozenDag] = useState<string | null>(null);
  const [planModus, setPlanModus] = useState(false);
  const [ook, setOok] = useState<string[]>([]);
  const [beheer, setBeheer] = useState(false);
  const [fout, setFout] = useState("");
  const invoer = useRef<HTMLInputElement>(null);

  // Blijft de app openstaan tot na maandag, dan springt de dag mee naar vandaag.
  const dag = gekozenDag && gekozenDag >= week && gekozenDag <= plusDagen(week, 13) ? gekozenDag : vandaag;
  const lid = leden.find((l) => l.id === lidId) ?? leden[0];
  const namen = leden.map((l) => l.naam);
  // Wat gepland stond voor een sport die intussen gewist is, telt niet meer.
  const planning = allePlannen.filter((p) => sporten.some((s) => s.id === p.sportId));
  // Een dag die nog komt, kan je alleen plannen; een voorbije dag alleen afvinken. Vandaag kan allebei.
  const plannen = dag > vandaag || (dag === vandaag && planModus);
  const weekVanDag = dag > plusDagen(week, 6) ? plusDagen(week, 7) : week;
  const programma = geplandOpDag(planning, logs, sporten, leden, dag);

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
        <div role="group" aria-label="Kies een gezinslid" className="flex flex-col gap-2">
          {ringRijen(leden).map((rij) => (
            <div key={rij[0].id} className="flex justify-center gap-1.5">
              {rij.map((l) => (
                <Ring
                  key={l.id}
                  naam={l.naam}
                  kleur={l.kleur}
                  gedaan={gedaan(logs, l.id)}
                  doel={l.doel}
                  gekozen={l.id === lid.id}
                  onKies={() => {
                    setLidId(l.id);
                    setOok([]);
                  }}
                />
              ))}
            </div>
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
          {plannen ? `Sport plannen voor ${lid.naam}` : `Wat deed ${lid.naam}?`}
        </h2>
        <div role="group" aria-label="Week" className="grid grid-cols-2 gap-2">
          {[week, plusDagen(week, 7)].map((w, i) => (
            <button key={w} type="button" aria-pressed={w === weekVanDag} onClick={() => setGekozenDag(i ? w : vandaag)} className={keuze(w === weekVanDag)}>
              {i ? "Volgende week" : "Deze week"}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Dag" className="grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => plusDagen(weekVanDag, i)).map((d) => {
            const bolletjes = dagBolletjes(planning, logs, leden, d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === dag}
                aria-label={[`${dagnaam(d)} ${Number(d.slice(8))}${d === vandaag ? " (vandaag)" : ""}`, ...bolletjes.map((b) => `${b.lid.naam} ${[b.gedaan && "gesport", b.gepland && "gepland"].filter(Boolean).join(" en ")}`)].join(", ")}
                onClick={() => setGekozenDag(d)}
                className={`flex min-h-16 min-w-0 flex-col items-center justify-center rounded-2xl border-2 text-sm font-bold ${d === dag ? "border-accent" : d === vandaag ? "border-line" : "border-transparent"} bg-bg`}
              >
                {dagKort(d).slice(0, 2)}
                <span className="text-base leading-tight font-extrabold">{Number(d.slice(8))}</span>
                <span aria-hidden="true" className="flex h-2.5 gap-0.5">
                  {bolletjes.slice(0, 4).map(({ lid: l, gedaan: vol }) => (
                    <span key={l.id} className="size-2.5 rounded-full border-2" style={{ borderColor: `var(--lid-${l.kleur % 4}-fel)`, background: vol ? `var(--lid-${l.kleur % 4}-fel)` : undefined }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <p className="-mt-2 text-sm text-muted">Vol bolletje = gesport, open bolletje = gepland.</p>
        {dag === vandaag && (
          <div role="group" aria-label="Gedaan of plannen" className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={!plannen} onClick={() => setPlanModus(false)} className={keuze(!plannen)}>
              Al gedaan
            </button>
            <button type="button" aria-pressed={plannen} onClick={() => setPlanModus(true)} className={keuze(plannen)}>
              Nog plannen
            </button>
          </div>
        )}
        {plannen && leden.length > 1 && !beheer && (
          <div role="group" aria-label="Wie doet mee?" className="flex flex-col gap-2">
            <span className="text-sm font-bold">Ook voor</span>
            {ringRijen(leden.filter((l) => l.id !== lid.id), 3).map((rij) => (
              <div key={rij[0].id} className="flex gap-2">
              {rij.map((l) => {
                const aan = ook.includes(l.id);
                return (
                  <button key={l.id} type="button" aria-pressed={aan} onClick={() => setOok(aan ? ook.filter((id) => id !== l.id) : [...ook, l.id])} className={`min-h-11 min-w-0 flex-1 truncate rounded-full border-2 px-2 text-sm font-bold ${aan ? "border-accent" : "border-line"}`}>
                    {aan && <span aria-hidden="true">✓ </span>}
                    {l.naam}
                  </button>
                );
              })}
              </div>
            ))}
          </div>
        )}
        <p className="font-bold">{plannen ? `Tik op de sport voor ${dagLang(dag)}` : `Tik op wat ${lid.naam} deed op ${dagLang(dag)}`}</p>
        <ul className="flex flex-wrap gap-2">
          {sporten.map((s) => {
            const log = { lidId: lid.id, sportId: s.id, datum: dag };
            const isGepland = (p: SportPlan) => planning.some((x) => zelfdeSport(x, p));
            const lidIds = [lid.id, ...ook];
            const plannenVoor = lidIds.map((id) => ({ ...log, lidId: id }));
            const gelogd = logs.some((l) => zelfdeSport(l, log));
            const aan = plannen ? plannenVoor.every(isGepland) : gelogd;
            const open = !gelogd && isGepland(log);
            const tik = () =>
              plannen
                ? doe({ soort: "plan", plannen: plannenVoor, aan: !aan }, () => sportPlannen({ lidIds, sportId: s.id, datum: dag, gepland: !aan }))
                : doe({ soort: "log", log, aan: !aan }, () => sportLoggen({ lidId: lid.id, sportId: s.id, datum: dag, gedaan: !aan }));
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
                    aria-label={!plannen && open ? `${s.naam}, gepland` : undefined}
                    onClick={tik}
                    className={`min-h-11 rounded-full border-2 px-4 font-bold ${aan ? "border-transparent" : "bg-bg"} ${open && !aan ? "border-dashed" : ""}`}
                    style={aan ? { background: `var(--lid-${lid.kleur % 4}-fel)`, color: "#14201a" } : { borderColor: open ? `var(--lid-${lid.kleur % 4}-fel)` : "var(--line)" }}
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

      {programma.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-extrabold">Gepland op {dagLang(dag)}</h2>
          <ul className="flex flex-col gap-2">
            {programma.map(({ naam, klaar, ...p }) => {
              const wie = leden.find((l) => l.id === p.lidId)!.naam;
              return (
                <PlanRij
                  key={`${p.sportId}:${p.lidId}`}
                  titel={naam}
                  icoon={<SportIcoon naam={naam} />}
                  onder={wie}
                  klaar={klaar}
                  leden={leden}
                  wie={[p.lidId]}
                  onVink={dag > vandaag ? undefined : (aan) => doe({ soort: "log", log: p, aan }, () => sportLoggen({ ...p, gedaan: aan }))}
                  actie={
                    <button
                      type="button"
                      aria-label={`Haal ${naam} van ${wie} uit de planning`}
                      onClick={() => doe({ soort: "plan", plannen: [p], aan: false }, () => sportPlannen({ lidIds: [p.lidId], sportId: p.sportId, datum: p.datum, gepland: false }))}
                      className="grid size-11 shrink-0 place-items-center font-bold"
                    >
                      ✕
                    </button>
                  }
                />
              );
            })}
          </ul>
        </section>
      )}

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
