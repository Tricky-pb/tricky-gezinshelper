"use client";
import { useState } from "react";
import { Button } from "@/components/Button";
import { WieKiezer } from "@/components/Leden";
import { activiteitBewaren, activiteitWissen, type Uitslag } from "@/lib/planning/acties";
import type { Activiteit } from "@/lib/planning/agenda";
import type { Lid } from "@/lib/planning/server";

type Props = { activiteit: Activiteit | null; startDatum: string; leden: Lid[]; onKlaar: (datum: string | null) => void };

const veld = "min-h-12 w-full min-w-0 rounded-2xl border border-line bg-bg px-4 text-base";

export function ActiviteitForm({ activiteit, startDatum, leden, onKlaar }: Props) {
  const [wie, setWie] = useState(() => (activiteit?.wie ?? []).filter((id) => leden.some((l) => l.id === id)));
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");

  async function doe(actie: () => Promise<Uitslag>, datum: string | null) {
    setBezig(true);
    setFout("");
    try {
      const uit = await actie();
      if (uit.fout) setFout(uit.fout);
      else onKlaar(datum);
    } catch {
      setFout("Geen verbinding. Probeer het opnieuw.");
    }
    setBezig(false);
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const tekst = (naam: string) => String(f.get(naam) ?? "");
        const datum = tekst("datum");
        doe(() => activiteitBewaren({ id: activiteit?.id ?? null, titel: tekst("titel"), datum, van: tekst("van"), tot: tekst("tot"), wie }), datum);
      }}
    >
      <label className="block">
        <span className="mb-1 block font-bold">Wat?</span>
        <input name="titel" defaultValue={activiteit?.titel} required maxLength={120} autoComplete="off" placeholder="bv. Tandarts" className={veld} />
      </label>
      <label className="block">
        <span className="mb-1 block font-bold">Wanneer?</span>
        <input name="datum" type="date" defaultValue={activiteit?.datum ?? startDatum} required className={veld} />
      </label>
      <div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="mb-1 block font-bold">Van</span>
            <input name="van" type="time" defaultValue={activiteit?.van ?? ""} className={veld} />
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block font-bold">Tot</span>
            <input name="tot" type="time" defaultValue={activiteit?.tot ?? ""} className={veld} />
          </label>
        </div>
        <p className="mt-1 text-sm text-muted">Geen uur? Dan staat het er voor de hele dag.</p>
      </div>
      <WieKiezer leden={leden} wie={wie} onWijzig={setWie} />
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={bezig}>
          {activiteit ? "Bewaar" : "Voeg toe"}
        </Button>
        {activiteit && (
          <Button variant="tekst" disabled={bezig} onClick={() => doe(() => activiteitWissen(activiteit.id), null)}>
            Verwijder
          </Button>
        )}
      </div>
    </form>
  );
}
