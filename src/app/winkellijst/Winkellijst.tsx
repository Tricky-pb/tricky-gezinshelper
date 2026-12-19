"use client";
// De winkellijst: een tik zet iets op "in huis" en dan verdwijnt het van de lijst, bij iedereen.
import { startTransition, useOptimistic, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Sheet } from "@/components/Sheet";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { winkellijstTekst } from "@/lib/whatsapp/tekst";
import { eigenItemToevoegen, eigenItemWissen, lijstLeegmaken, zetInHuis, type LijstUitslag } from "@/lib/winkellijst/acties";
import { AFDELINGEN, afdelingVan, itemTekst, perAfdeling, type LijstItem } from "@/lib/winkellijst/lijst";

type Wijziging =
  | { soort: "vink"; id: string; inHuis: boolean }
  | { soort: "bij"; tekst: string }
  | { soort: "weg"; ids: ReadonlySet<string> }
  | { soort: "leeg"; ids: ReadonlySet<string> };

function pasToe(items: LijstItem[], w: Wijziging): LijstItem[] {
  switch (w.soort) {
    case "vink":
      return items.map((i) => (i.id === w.id ? { ...i, inHuis: w.inHuis } : i));
    case "bij":
      return [
        ...items,
        { id: `nieuw ${items.length} ${w.tekst}`, tekst: w.tekst, aantal: 1, afdeling: afdelingVan(w.tekst), inHuis: false, voor: [], bronnen: [], eigenId: "" },
      ];
    case "weg":
      return items.filter((i) => !w.ids.has(i.id));
    case "leeg":
      return items.filter((i) => !(i.eigenId && w.ids.has(i.id))).map((i) => (w.ids.has(i.id) ? { ...i, inHuis: true } : i));
  }
}

export function Winkellijst({ items: opgeslagen, van, tot }: { items: LijstItem[]; van: string; tot: string }) {
  const [items, toonAlvast] = useOptimistic(opgeslagen, pasToe);
  const [fout, setFout] = useState("");
  const [leegmaken, setLeegmaken] = useState(false);
  const invoer = useRef<HTMLInputElement>(null);

  const groepen = perAfdeling(items);
  const teKopen = groepen.reduce((n, g) => n + g.items.length, 0);
  const inHuis = items.filter((i) => i.inHuis);

  function doe(wijziging: Wijziging, actie: () => Promise<LijstUitslag>) {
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

  const vink = (i: LijstItem) =>
    doe({ soort: "vink", id: i.id, inHuis: !i.inHuis }, () => zetInHuis({ bronnen: i.bronnen, eigenId: i.eigenId }, !i.inHuis));

  const rij = (i: LijstItem) => (
    <li key={i.id} className="flex items-center border-b border-line last:border-0">
      {/* eigenId "" = net toegevoegd en nog niet bewaard */}
      <label className="flex min-h-13 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
        <input type="checkbox" checked={i.inHuis} disabled={i.eigenId === ""} onChange={() => vink(i)} className="size-6 shrink-0 accent-(--accent)" />
        <span className="min-w-0">
          <span className={`block font-bold [overflow-wrap:anywhere] ${i.inHuis ? "text-muted line-through" : ""}`}>{itemTekst(i)}</span>
          {i.voor.length > 0 && <span className="block text-sm text-muted">{i.voor.join(", ")}</span>}
        </span>
      </label>
      {i.eigenId && (
        <button
          type="button"
          aria-label={`Verwijder ${i.tekst}`}
          onClick={() => doe({ soort: "weg", ids: new Set([i.id]) }, () => eigenItemWissen(i.eigenId!))}
          className="grid size-11 shrink-0 place-items-center rounded-full text-xl text-muted"
        >
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </li>
  );

  return (
    <>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const tekst = invoer.current!.value.trim();
          if (!tekst) return;
          invoer.current!.value = "";
          doe({ soort: "bij", tekst }, () => eigenItemToevoegen(tekst));
        }}
      >
        <input
          ref={invoer}
          maxLength={120}
          autoComplete="off"
          enterKeyHint="done"
          aria-label="Zelf iets op de lijst zetten"
          placeholder="Zelf iets toevoegen"
          className="min-h-12 min-w-0 flex-1 rounded-2xl border border-line bg-card px-4 text-base"
        />
        <Button type="submit">Voeg toe</Button>
      </form>

      <p role="status" className="text-muted">
        {teKopen ? `${teKopen} nog te kopen. Tik aan wat je hebt of al in huis is.` : "Alles is al in huis."}
      </p>
      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}

      {teKopen > 0 && <WhatsAppKnop tekst={winkellijstTekst(items, van, tot)}>Stuur lijst via WhatsApp</WhatsAppKnop>}

      {groepen.map(({ afdeling, items: lijst }) => (
        <Card key={afdeling}>
          <h2 className="text-lg font-extrabold">
            {AFDELINGEN[afdeling].emoji} {AFDELINGEN[afdeling].naam}
          </h2>
          <ul className="mt-1">{lijst.map(rij)}</ul>
        </Card>
      ))}

      {inHuis.length > 0 && (
        <details className="rounded-3xl border border-line bg-card px-5">
          <summary className="flex min-h-14 cursor-pointer items-center font-extrabold">✓ In huis ({inHuis.length})</summary>
          <p className="text-sm text-muted">Tik iets uit om het terug op de lijst te zetten.</p>
          <ul className="pb-3">{inHuis.map(rij)}</ul>
        </details>
      )}

      {items.some((i) => !i.inHuis || i.eigenId) && (
        <Button variant="tekst" onClick={() => setLeegmaken(true)}>
          Lijst leegmaken
        </Button>
      )}
      <Sheet open={leegmaken} titel="Lijst leegmaken?" onSluit={() => setLeegmaken(false)}>
        <p>
          Voor een nieuwe week: alle ingrediënten gaan naar &quot;In huis&quot; en jullie eigen items verdwijnen, voor het hele gezin. Nieuwe dagen in het
          weekmenu komen er vanzelf weer bij.
        </p>
        <Button
          className="mt-5 w-full"
          onClick={() => {
            setLeegmaken(false);
            const bronnen = items.filter((i) => !i.inHuis).flatMap((i) => i.bronnen);
            const eigen = items.flatMap((i) => (i.eigenId ? [i.eigenId] : []));
            doe({ soort: "leeg", ids: new Set(items.map((i) => i.id)) }, () => lijstLeegmaken(bronnen, eigen));
          }}
        >
          Ja, maak leeg
        </Button>
      </Sheet>
    </>
  );
}
