"use client";
import { useState, useTransition, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { demoBekijken, demoOvernemen, type Overzicht } from "@/lib/demo/acties";
import { FOTO, leesDemo } from "@/lib/demo/demo";
import { bewaarFoto } from "@/lib/gerechten/foto";

const COMMANDO = "copy(localStorage.getItem('weekmenu'))";
const NAMEN: Record<keyof Overzicht["aantal"], [een: string, meer: string]> = {
  gerechten: ["eigen gerecht", "eigen gerechten"],
  voorkeuren: ["gerecht met een hartje of eigen frequentie", "gerechten met een hartje of eigen frequentie"],
  taken: ["taak", "taken"],
  activiteiten: ["afspraak", "afspraken"],
  sjablonen: ["vaste taaknaam", "vaste taaknamen"],
  sporten: ["sport", "sporten"],
  beloningen: ["beloning", "beloningen"],
};

/** De tekst voor de server: alleen wat we overnemen, met de foto's (te groot) apart. */
function splits(ruw: string): { json: string; fotos: Map<string, string> } {
  let d = JSON.parse(ruw.trim());
  if (typeof d === "string") d = JSON.parse(d);
  const fotos = new Map<string, string>();
  const custom = (Array.isArray(d.custom) ? d.custom : []).map((g: { id?: unknown; e?: unknown } | null) => {
    const foto = typeof g?.e === "string" && FOTO.exec(g.e)?.[0];
    if (foto) fotos.set(String(g?.id), foto);
    return { ...g, e: undefined };
  });
  const { freq, fav, tasks, acts, names, presets, sp, sk } = d;
  return { json: JSON.stringify({ custom, freq, fav, tasks, acts, names, presets, sp, sk: { rw: sk?.rw } }), fotos };
}

type Gelezen = ReturnType<typeof splits> & { overzicht: Overzicht };

export function Overnemen({ gezinId }: { gezinId: string }) {
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");
  const [gelezen, setGelezen] = useState<Gelezen | null>(null);
  const [klaar, setKlaar] = useState("");

  const probeer = (werk: () => Promise<void>) => {
    setFout("");
    start(async () => {
      try {
        await werk();
      } catch {
        setFout("Dat lukte niet. Kijk je verbinding na en probeer het opnieuw.");
      }
    });
  };

  function bekijk(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    probeer(async () => {
      const bestand = form.get("bestand");
      const ruw = bestand instanceof File && bestand.size ? await bestand.text() : String(form.get("tekst"));
      if (!leesDemo(ruw)) return setFout("Dit zijn geen gegevens van de demo. Kopieer de tekst opnieuw, helemaal van { tot }.");
      const deel = splits(ruw);
      const overzicht = await demoBekijken(deel.json);
      if ("fout" in overzicht) return setFout(overzicht.fout);
      setGelezen({ ...deel, overzicht });
    });
  }

  function neemOver({ json, fotos, overzicht }: Gelezen) {
    probeer(async () => {
      const paden: Record<string, string> = {};
      let zonder = 0;
      for (const id of overzicht.nieuweGerechten) {
        const foto = fotos.get(id);
        if (!foto) continue;
        try {
          paden[id] = await bewaarFoto(gezinId, await (await fetch(foto)).blob());
        } catch {
          zonder++;
        }
      }
      const uit = await demoOvernemen(json, paden);
      if (uit.fout) return setFout(uit.fout);
      setKlaar(zonder ? `Alles staat in de app. Bij ${zonder} ${zonder === 1 ? "gerecht" : "gerechten"} lukte de foto niet; die kan je op het recept toevoegen.` : "Alles staat in de app.");
    });
  }

  const melding = fout && (
    <p role="alert" className="font-bold text-danger">
      {fout}
    </p>
  );

  if (klaar) {
    return (
      <Card>
        <p role="status" className="font-bold">
          {klaar}
        </p>
      </Card>
    );
  }

  if (gelezen) {
    const { aantal, onbekend } = gelezen.overzicht;
    const lijst = (Object.keys(NAMEN) as (keyof typeof NAMEN)[]).filter((k) => aantal[k]);
    return (
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-extrabold">{lijst.length ? "Dit komt erbij" : "Niets nieuws gevonden"}</h2>
        {lijst.length ? (
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {lijst.map((k) => (
              <li key={k}>
                {aantal[k]} {NAMEN[k][aantal[k] === 1 ? 0 : 1]}
              </li>
            ))}
          </ul>
        ) : (
          <p>Alles uit de demo staat al in de app.</p>
        )}
        {onbekend.length > 0 && <p>Geen gezinslid in de app: {onbekend.join(", ")}. Hun taken en afspraken komen mee zonder naam.</p>}
        {lijst.length > 0 && (
          <>
            <p className="text-sm text-muted">Er wordt niets gewijzigd of gewist. Afspraken en taken komen op de eerstvolgende keer dat het die dag is.</p>
            {melding}
            <Button disabled={bezig} onClick={() => neemOver(gelezen)}>
              {bezig ? "Bezig met overnemen…" : "Neem dit over"}
            </Button>
          </>
        )}
        <Button variant="tekst" disabled={bezig} onClick={() => setGelezen(null)}>
          Terug
        </Button>
      </Card>
    );
  }

  return (
    <>
      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Zo haal je ze uit de demo</h2>
        <p className="text-sm text-muted">Dit kan alleen op een computer, in de browser waarin je de demo gebruikte: de demo bewaarde alles daar.</p>
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li>Open de demo, klik met de rechtermuisknop midden in de demo en kies Inspecteren.</li>
          <li>Open het tabblad Console. Staat er links bovenaan een keuzelijst met &ldquo;top&rdquo;, kies daar dan het venster van de demo.</li>
          <li>
            Plak dit en druk op Enter:
            <code className="mt-1 block select-all rounded-xl border border-line bg-bg p-3 text-sm break-all">{COMMANDO}</code>
          </li>
          <li>De gegevens zijn nu gekopieerd. Plak ze hieronder.</li>
        </ol>
      </Card>
      <Card>
        <form onSubmit={bekijk} className="flex flex-col gap-4">
          <label className="font-bold">
            Plak hier de tekst
            <textarea name="tekst" rows={5} spellCheck={false} className="mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base font-normal" />
          </label>
          <label className="font-bold">
            Of kies een bestand
            <input name="bestand" type="file" accept=".json,.txt,application/json,text/plain" className="mt-1 block min-h-11 w-full text-base font-normal" />
          </label>
          {melding}
          <Button type="submit" disabled={bezig}>
            {bezig ? "Bezig met lezen…" : "Bekijk wat erin zit"}
          </Button>
        </form>
      </Card>
    </>
  );
}
