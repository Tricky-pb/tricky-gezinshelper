"use client";
// Kaart om het gezin uit te nodigen: WhatsApp-knop, de link zelf en kopiëren.
import { useState } from "react";
import { uitnodigingTekst, waLink } from "@/lib/whatsapp/tekst";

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
      <a
        href={waLink(uitnodigingTekst(gezinsnaam, url))}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold text-white"
        style={{ background: "#25D366" }}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
        </svg>
        Nodig uit via WhatsApp
      </a>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-xl border border-line bg-bg px-3 py-3 text-sm">{url}</code>
        <button
          type="button"
          onClick={kopieer}
          className="min-h-11 shrink-0 rounded-xl border border-line px-4 font-bold"
          aria-live="polite"
        >
          {gekopieerd ? "Gekopieerd" : "Kopieer"}
        </button>
      </div>
    </div>
  );
}
