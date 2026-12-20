"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { Sheet } from "@/components/Sheet";
import { gerechtWissen } from "@/lib/gerechten/acties";

/** Wist een eigen gerecht voorgoed, met zijn foto. Standaardgerechten zijn van iedereen en kunnen alleen verborgen worden. */
export function Definitief({ id, naam }: { id: string; naam: string }) {
  const [open, setOpen] = useState(false);
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");
  return (
    <>
      <button type="button" aria-label={`Wis ${naam} voorgoed`} onClick={() => setOpen(true)} className="grid size-11 shrink-0 place-items-center text-muted">
        <span aria-hidden="true">✕</span>
      </button>
      <Sheet open={open} titel="Voorgoed wissen?" onSluit={() => setOpen(false)}>
        <p>
          Het recept en de foto van <strong>{naam}</strong> verdwijnen voorgoed. Staat het nog op het menu, dan wordt die dag leeg. Dit kan je niet ongedaan maken.
        </p>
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
              const uit = await gerechtWissen(id);
              if (uit.fout) setFout(uit.fout);
            })
          }
        >
          {bezig ? "Bezig…" : "Ja, wis voorgoed"}
        </Button>
      </Sheet>
    </>
  );
}
