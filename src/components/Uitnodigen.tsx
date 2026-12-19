"use client";
// Kaart om het gezin uit te nodigen: WhatsApp-knop, de link zelf en kopiëren.
import { useState } from "react";
import { Button } from "@/components/Button";
import { WhatsAppKnop } from "@/components/WhatsAppKnop";
import { uitnodigingTekst } from "@/lib/whatsapp/tekst";

export function Uitnodigen({ gezinsnaam, url }: { gezinsnaam: string; url: string }) {
  const [gekopieerd, setGekopieerd] = useState(false);
  const kopieer = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setGekopieerd(true);
      setTimeout(() => setGekopieerd(false), 2000);
    } catch {
      setGekopieerd(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <WhatsAppKnop tekst={uitnodigingTekst(gezinsnaam, url)}>Nodig uit via WhatsApp</WhatsAppKnop>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-xl border border-line bg-bg px-3 py-3 text-sm">{url}</code>
        <Button variant="rand" onClick={kopieer} className="shrink-0" aria-live="polite">
          {gekopieerd ? "Gekopieerd" : "Kopieer"}
        </Button>
      </div>
    </div>
  );
}
