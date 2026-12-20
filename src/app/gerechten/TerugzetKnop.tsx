"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { gerechtTerugzetten } from "@/lib/gerechten/acties";

/** Zet een verwijderd gerecht terug. */
export function TerugzetKnop({ id, naam }: { id: string; naam: string }) {
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState(false);
  return (
    <Button variant="rand" aria-label={`Zet ${naam} terug`} disabled={bezig} onClick={() => start(async () => setFout(!(await gerechtTerugzetten(id)).ok))}>
      {bezig ? "Bezig…" : fout ? "Lukte niet, opnieuw" : "Terugzetten"}
    </Button>
  );
}
