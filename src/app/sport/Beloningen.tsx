"use client";
// Kiezen voor welke beloning jullie gaan, de lijst aanpassen, en het winscherm.
import { startTransition, useOptimistic, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Sheet } from "@/components/Sheet";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { beloningKiezen, beloningToevoegen, beloningWissen, zetBeloningWeken, zetMaxGemist, type SportUitslag } from "@/lib/sport/acties";
import { MAX_GEMIST, MAX_WEKEN, type Beloning, type Streak } from "@/lib/sport/streak";
import { gewonnenTekst } from "@/lib/whatsapp/tekst";

type Stand = { beloningen: Beloning[]; maxGemist: number };
type Wijziging = { soort: "weken"; id: string; weken: number } | { soort: "weg"; id: string } | { soort: "gemist"; n: number };

function pasToe(s: Stand, w: Wijziging): Stand {
  if (w.soort === "gemist") return { ...s, maxGemist: w.n };
  if (w.soort === "weg") return { ...s, beloningen: s.beloningen.filter((b) => b.id !== w.id) };
  return { ...s, beloningen: s.beloningen.map((b) => (b.id === w.id ? { ...b, weken: w.weken } : b)) };
}

const rond = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-bg text-xl font-bold disabled:opacity-40";

export function Beloningen({ streak, beloningen: b0 }: { streak: Streak; beloningen: Beloning[] }) {
  const [{ beloningen, maxGemist }, toonAlvast] = useOptimistic({ beloningen: b0, maxGemist: streak.maxGemist }, pasToe);
  const [open, setOpen] = useState(false);
  const [bevestig, setBevestig] = useState<Beloning | null>(null);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");

  function doe(wijziging: Wijziging | null, actie: () => Promise<SportUitslag>, daarna?: () => void) {
    setFout("");
    setBezig(true);
    startTransition(async () => {
      if (wijziging) toonAlvast(wijziging);
      try {
        const uit = await actie();
        if (uit.fout) setFout(uit.fout);
        else daarna?.();
      } catch {
        setFout("Geen verbinding. Probeer het opnieuw.");
      }
      setBezig(false);
    });
  }

  const sluit = () => {
    setOpen(false);
    setBevestig(null);
    setFout("");
  };

  // De lopende week blijft meetellen, ook voor een andere beloning.
  const vervalt = streak.goed - (streak.dezeWeek ? 1 : 0);

  function kies(b: Beloning) {
    // Is er al iets opgebouwd, vraag dan eerst of dat weg mag.
    if (!streak.gewonnen && streak.reeks.length > (streak.dezeWeek ? 1 : 0) && bevestig?.id !== b.id) setBevestig(b);
    else doe(null, () => beloningKiezen(b.id), sluit);
  }

  return (
    <>
      {streak.gewonnen && (
        <Card className="flex flex-col items-center gap-3 border-2 border-accent text-center">
          <span aria-hidden="true" className="text-7xl leading-none motion-safe:animate-bounce">
            {streak.gewonnen.emoji}
          </span>
          <h2 className="text-2xl font-extrabold">🎉 {streak.gewonnen.naam} is vrijgespeeld!</h2>
          <p className="text-muted">
            Jullie haalden {streak.goed} {streak.goed === 1 ? "week" : "weken"} je weekdoel. Tijd om dat te vieren!
          </p>
          <WhatsAppKnop tekst={gewonnenTekst(streak.gewonnen)}>Vertel het in WhatsApp</WhatsAppKnop>
          <Button onClick={() => setOpen(true)}>Kies een nieuwe beloning</Button>
        </Card>
      )}
      {!streak.gewonnen && (
        <Button variant="rand" onClick={() => setOpen(true)}>
          🎁 Beloningen
        </Button>
      )}

      <Sheet open={open} titel="Waar gaan jullie voor?" onSluit={sluit}>
        {fout && (
          <p role="alert" className="mb-3 font-bold text-danger">
            {fout}
          </p>
        )}
        {bevestig ? (
          <div className="flex flex-col gap-4">
            <p>
              Gaan jullie voor {bevestig.emoji} <b>{bevestig.naam}</b>? De telling begint dan opnieuw: jullie {vervalt} goede {vervalt === 1 ? "week vervalt" : "weken vervallen"}.
            </p>
            <Button disabled={bezig} onClick={() => kies(bevestig)}>
              Ja, begin opnieuw
            </Button>
            <Button variant="rand" onClick={() => setBevestig(null)}>
              Nee, ga verder
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <ul className="flex flex-col gap-2">
              {beloningen.map((b) => {
                const nu = !streak.gewonnen && b.id === streak.beloning?.id;
                const inGebruik = b.id === streak.beloning?.id || b.id === streak.gewonnen?.id;
                return (
                  <li key={b.id} className={`flex items-center gap-1 rounded-2xl border-2 p-1.5 ${nu ? "border-accent" : "border-line"}`}>
                    <button type="button" aria-pressed={nu} disabled={bezig || nu} onClick={() => kies(b)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 pl-1 text-left">
                      <span aria-hidden="true" className="text-2xl">
                        {b.emoji}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold [overflow-wrap:anywhere]">{b.naam}</span>
                        <span className="block text-sm text-muted">
                          {b.weken} {b.weken === 1 ? "week" : "weken"}
                          {nu && " · nu bezig"}
                        </span>
                      </span>
                    </button>
                    <button type="button" aria-label={`Minder weken voor ${b.naam}`} disabled={b.weken <= 1} onClick={() => doe({ soort: "weken", id: b.id, weken: b.weken - 1 }, () => zetBeloningWeken(b.id, b.weken - 1))} className={rond}>
                      −
                    </button>
                    <button type="button" aria-label={`Meer weken voor ${b.naam}`} disabled={b.weken >= MAX_WEKEN} onClick={() => doe({ soort: "weken", id: b.id, weken: b.weken + 1 }, () => zetBeloningWeken(b.id, b.weken + 1))} className={rond}>
                      +
                    </button>
                    {!inGebruik && (
                      <button type="button" aria-label={`Verwijder ${b.naam}`} onClick={() => doe({ soort: "weg", id: b.id }, () => beloningWissen(b.id))} className="grid size-11 shrink-0 place-items-center text-muted">
                        <span aria-hidden="true">✕</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                doe(null, () => beloningToevoegen({ emoji: String(f.get("emoji")), naam: String(f.get("naam")), weken: Number(f.get("weken")) }), () => form.reset());
              }}
            >
              <h3 className="font-extrabold">Zelf een beloning toevoegen</h3>
              <div className="grid grid-cols-[4rem_1fr_4.5rem] gap-2">
                <input name="emoji" aria-label="Emoji" maxLength={16} defaultValue="⭐" autoComplete="off" className="min-h-12 min-w-0 rounded-2xl border border-line bg-bg text-center text-xl" />
                <input name="naam" aria-label="Naam van de beloning" required maxLength={60} autoComplete="off" placeholder="bv. Pretpark" className="min-h-12 min-w-0 rounded-2xl border border-line bg-bg px-3 text-base" />
                <input name="weken" aria-label="Aantal weken" type="number" inputMode="numeric" min={1} max={MAX_WEKEN} defaultValue={5} required className="min-h-12 min-w-0 rounded-2xl border border-line bg-bg text-center text-base" />
              </div>
              <Button type="submit" variant="rand" disabled={bezig}>
                Voeg toe
              </Button>
            </form>

            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">Missers toegestaan</span>
                <span className="block text-sm text-muted">Mis je er één meer, dan begint de streak opnieuw.</span>
              </span>
              <button type="button" aria-label="Minder missers" disabled={maxGemist <= 0} onClick={() => doe({ soort: "gemist", n: maxGemist - 1 }, () => zetMaxGemist(maxGemist - 1))} className={rond}>
                −
              </button>
              <output aria-label="Missers toegestaan" className="w-6 text-center text-xl font-extrabold">
                {maxGemist}
              </output>
              <button type="button" aria-label="Meer missers" disabled={maxGemist >= MAX_GEMIST} onClick={() => doe({ soort: "gemist", n: maxGemist + 1 }, () => zetMaxGemist(maxGemist + 1))} className={rond}>
                +
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
