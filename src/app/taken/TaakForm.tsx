"use client";
import { useState } from "react";
import { Button } from "@/components/Button";
import { WieKiezer } from "@/components/Leden";
import { dagKort, dagnaam, plusDagen } from "@/lib/datum";
import { sjabloonWissen, taakBewaren, taakWissen, type Uitslag } from "@/lib/planning/acties";
import type { Lid } from "@/lib/planning/server";
import type { TaakInWeek } from "@/lib/planning/taken";

type Props = {
  /** null = een nieuwe taak. */
  taak: TaakInWeek | null;
  /** Maandag van de week waarin de taak komt. */
  week: string;
  startDatum: string;
  leden: Lid[];
  sjablonen: { id: string; titel: string }[];
  onKlaar: () => void;
};

export const veld = "min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base";

export function TaakForm({ taak, week, startDatum, leden, sjablonen, onKlaar }: Props) {
  const [titel, setTitel] = useState(taak?.titel ?? "");
  const [datum, setDatum] = useState(taak?.datum ?? startDatum);
  const [wie, setWie] = useState(() => (taak?.wie ?? []).filter((id) => leden.some((l) => l.id === id)));
  const [herhalend, setHerhalend] = useState(taak?.herhalend ?? false);
  const [bewaarSjabloon, setBewaarSjabloon] = useState(false);
  const [beheer, setBeheer] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");

  async function doe(actie: () => Promise<Uitslag>, daarna?: () => void) {
    setBezig(true);
    setFout("");
    try {
      const uit = await actie();
      if (uit.fout) setFout(uit.fout);
      else daarna?.();
    } catch {
      setFout("Geen verbinding. Probeer het opnieuw.");
    }
    setBezig(false);
  }

  const bekend = sjablonen.some((s) => s.titel.toLowerCase() === titel.trim().toLowerCase());
  const dagen = Array.from({ length: 7 }, (_, i) => plusDagen(week, i));
  // Een taak van vorige week mag op haar oude dag blijven staan.
  if (!dagen.includes(datum)) dagen.unshift(datum);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        doe(() => taakBewaren({ id: taak?.id ?? null, titel, datum, wie, herhalend, bewaarSjabloon: bewaarSjabloon && !bekend }), onKlaar);
      }}
    >
      <label className="block">
        <span className="mb-1 block font-bold">Wat?</span>
        <input value={titel} onChange={(e) => setTitel(e.target.value)} required maxLength={120} autoComplete="off" placeholder="bv. Vuilnis buiten zetten" className={veld} />
      </label>

      {!taak && sjablonen.length > 0 && (
        <div>
          <div className="flex items-center justify-between">
            <span className="font-bold">Snel kiezen</span>
            <Button variant="tekst" className="text-sm" aria-pressed={beheer} onClick={() => setBeheer(!beheer)}>
              {beheer ? "Klaar" : "Aanpassen"}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {sjablonen.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={bezig}
                aria-label={beheer ? `Verwijder sjabloon ${s.titel}` : undefined}
                onClick={() => (beheer ? doe(() => sjabloonWissen(s.id)) : setTitel(s.titel))}
                className={`min-h-11 rounded-full border px-4 text-sm font-bold ${!beheer && s.titel === titel ? "border-accent bg-accent text-on-accent" : "border-line bg-bg"}`}
              >
                {s.titel}
                {beheer && <span aria-hidden="true"> ✕</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <fieldset>
        <legend className="mb-1 font-bold">Welke dag?</legend>
        <div className="grid grid-cols-4 gap-2">
          {dagen.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={d === datum}
              aria-label={`${dagnaam(d)} ${Number(d.slice(8))}`}
              onClick={() => setDatum(d)}
              className={`min-h-11 rounded-2xl border text-sm font-bold ${d === datum ? "border-accent bg-accent text-on-accent" : "border-line bg-bg"}`}
            >
              {dagKort(d)}
            </button>
          ))}
        </div>
      </fieldset>

      <WieKiezer leden={leden} wie={wie} onWijzig={setWie} />

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
          <input type="checkbox" checked={herhalend} onChange={(e) => setHerhalend(e.target.checked)} className="size-6 shrink-0 accent-(--accent)" />
          Elke week opnieuw
        </label>
        {!bekend && titel.trim() && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
            <input type="checkbox" checked={bewaarSjabloon} onChange={(e) => setBewaarSjabloon(e.target.checked)} className="size-6 shrink-0 accent-(--accent)" />
            Bewaar bij &quot;Snel kiezen&quot;
          </label>
        )}
      </div>

      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={bezig}>
          {taak ? "Bewaar" : "Voeg toe"}
        </Button>
        {taak && (
          <Button variant="tekst" disabled={bezig} onClick={() => doe(() => taakWissen(taak.id), onKlaar)}>
            {taak.herhalend ? "Verwijder (voor alle weken)" : "Verwijder"}
          </Button>
        )}
      </div>
    </form>
  );
}
