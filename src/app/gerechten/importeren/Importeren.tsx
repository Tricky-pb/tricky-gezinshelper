"use client";
import { useEffect, useState, useTransition, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { alsDataUrl, verklein } from "@/lib/gerechten/foto";
import { receptVanLink } from "@/lib/gerechten/importeren";
import { GerechtForm, type Begin } from "../GerechtForm";

/** Begint opnieuw als je het scherm verlaat (Next.js bewaart verlaten schermen). */
export function Importeren({ gezinId }: { gezinId: string }) {
  const [beurt, setBeurt] = useState(0);
  useEffect(() => () => setBeurt((b) => b + 1), []);
  return <Import key={beurt} gezinId={gezinId} />;
}

function Import({ gezinId }: { gezinId: string }) {
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");
  const [begin, setBegin] = useState<Begin | null>(null);

  function haal(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const link = String(new FormData(e.currentTarget).get("link"));
    setFout("");
    start(async () => {
      try {
        const uit = await receptVanLink(link);
        if ("fout" in uit) return setFout(uit.fout);
        let foto: Begin["foto"] = null;
        try {
          if (uit.foto) {
            const bestand = await verklein(uit.foto);
            foto = { bestand, url: await alsDataUrl(bestand) };
          }
        } catch {
          // Een foto die de browser niet kent: dan zonder.
        }
        setBegin({ ...uit.recept, foto });
      } catch {
        setFout("Dat lukte niet. Kijk je verbinding na en probeer het opnieuw.");
      }
    });
  }

  if (begin) {
    return (
      <>
        <p role="status" className="rounded-2xl border border-line bg-card p-4">
          <strong>Gevonden op {begin.bron}.</strong> Kies de soort, kijk alles na en tik op Opslaan. {begin.foto ? "De foto kan je nu of later vervangen." : "Er kwam geen foto mee; je kan er zelf een kiezen."}
        </p>
        <GerechtForm gezinId={gezinId} begin={begin} />
        <Button variant="tekst" onClick={() => setBegin(null)}>
          Andere link
        </Button>
      </>
    );
  }
  return (
    <Card>
      <form onSubmit={haal} className="flex flex-col gap-4">
        <label className="font-bold">
          Link van het recept
          <input name="link" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" required maxLength={4000} placeholder="https://…" className="mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base" />
        </label>
        <p className="text-sm text-muted">Open het recept op een receptensite, kopieer de link en plak hem hier. Je kijkt alles na voor het bewaard wordt.</p>
        {fout && (
          <p role="alert" className="font-bold text-danger">
            {fout}
          </p>
        )}
        <Button type="submit" disabled={bezig}>
          {bezig ? "Recept ophalen…" : "Haal het recept op"}
        </Button>
      </form>
    </Card>
  );
}
