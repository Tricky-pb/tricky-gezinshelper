"use client";
import { useState, useTransition } from "react";
import { fotoVervangen } from "@/lib/gerechten/acties";
import { bewaarFoto } from "@/lib/gerechten/foto";

/** Eén knop bij elk gerecht: kies een foto, en hij staat er voor het hele gezin. */
export function FotoVervangen({ id, gezinId, heeftFoto }: { id: string; gezinId: string; heeftFoto: boolean }) {
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");

  const vervang = (bestand: File) => {
    setFout("");
    start(async () => {
      try {
        const uit = await fotoVervangen(id, await bewaarFoto(gezinId, bestand));
        if (uit.fout) setFout(uit.fout);
      } catch {
        setFout("Deze foto kon ik niet bewaren. Probeer een andere foto.");
      }
    });
  };

  return (
    <div>
      <label
        className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-ink has-focus-visible:outline-3 has-focus-visible:outline-accent ${bezig ? "opacity-60" : "cursor-pointer"}`}
        style={{ background: "var(--glas)" }}
      >
        {bezig ? "Foto bewaren…" : heeftFoto ? "📷 Foto vervangen" : "📷 Foto toevoegen"}
        <input
          type="file"
          accept="image/*"
          disabled={bezig}
          className="sr-only"
          onChange={(e) => {
            const bestand = e.target.files?.[0];
            e.target.value = "";
            if (bestand) vervang(bestand);
          }}
        />
      </label>
      {fout && (
        <p role="alert" className="mt-2 font-bold">
          {fout}
        </p>
      )}
    </div>
  );
}
