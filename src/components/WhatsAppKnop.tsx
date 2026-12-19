import type { ReactNode } from "react";
import { waLink } from "@/lib/whatsapp/tekst";

type Props = { tekst: string; /** Zonder tekst op de knop: alleen het icoon, met dit label. */ label?: string; children?: ReactNode };

/** Opent WhatsApp met de tekst klaar; je kiest daar zelf de groep en verstuurt zelf. */
export function WhatsAppKnop({ tekst, label, children }: Props) {
  return (
    <a
      href={waLink(tekst)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={`flex min-h-12 min-w-12 items-center justify-center gap-2 font-extrabold ${children ? "rounded-2xl px-4" : "shrink-0 rounded-full"}`}
      style={{ background: "#25D366", color: "#0b2e16" }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
      </svg>
      {children}
    </a>
  );
}
