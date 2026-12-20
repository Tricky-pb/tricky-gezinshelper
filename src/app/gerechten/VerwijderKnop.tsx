"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { Sheet } from "@/components/Sheet";
import { gerechtVerwijderen } from "@/lib/gerechten/acties";

/** Verwijdert een gerecht voor het eigen gezin, na bevestiging. Terug te zetten bij "Verwijderde gerechten". */
export function VerwijderKnop({ id, naam }: { id: string; naam: string }) {
  const [open, setOpen] = useState(false);
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");

  return (
    <>
      <Button variant="rand" className="w-full !border-danger text-danger" onClick={() => setOpen(true)}>
        🗑️ Gerecht verwijderen
      </Button>
      <Sheet open={open} titel="Gerecht verwijderen?" onSluit={() => setOpen(false)}>
        <p>
          <strong>{naam}</strong> verdwijnt voor jullie gezin uit de gerechten en uit nieuwe weekmenu&apos;s. Staat het al op het menu, dan blijft die dag zoals hij is.
        </p>
        <p className="mt-2 text-muted">Spijt? Onderaan Gerechten, bij &quot;Verwijderde gerechten&quot;, zet je het terug.</p>
        {fout && (
          <p role="alert" className="mt-3 font-bold text-danger">
            {fout}
          </p>
        )}
        <Button
          disabled={bezig}
          className="mt-5 w-full"
          onClick={() =>
            start(async () => {
              const uit = await gerechtVerwijderen(id);
              if (uit?.fout) setFout(uit.fout);
            })
          }
        >
          {bezig ? "Bezig…" : "Ja, verwijderen"}
        </Button>
      </Sheet>
    </>
  );
}
