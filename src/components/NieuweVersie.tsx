"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const MINUUT = 60_000;
let laatst = 0;

/** Is iemand iets aan het invullen? Dan mag het scherm niet herladen. */
function bezig() {
  const velden = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input:not([type=checkbox], [type=radio], [type=file], [type=hidden]), textarea");
  return !!document.querySelector("dialog[open]") || !!document.activeElement?.matches("input, textarea, select") || [...velden].some((v) => v.value !== v.defaultValue);
}

/** Herlaadt als er een nieuwere versie online staat. Een app op het beginscherm blijft anders dagen op de oude. */
async function kijkVersie() {
  if (document.visibilityState !== "visible" || Date.now() - laatst < MINUUT) return;
  laatst = Date.now();
  try {
    const antwoord = await fetch("/versie", { cache: "no-store" });
    const online = antwoord.ok && !antwoord.redirected ? (await antwoord.text()).trim() : "";
    if (!online || online === process.env.VERSIE) return;
    // Bezig met iets? Dan bij de volgende kans opnieuw kijken.
    if (bezig()) laatst = 0;
    // Hoogstens één keer per versie, zodat een haperend netwerk nooit een lus geeft.
    else if (sessionStorage.getItem("versie") !== online) {
      sessionStorage.setItem("versie", online);
      location.reload();
    }
  } catch {
    // Geen internet: later opnieuw.
  }
}

/** Kijkt bij het openen, terugkomen en wisselen van scherm of er een nieuwe versie is. Alleen binnen <Suspense>. */
export function NieuweVersie() {
  const pad = usePathname();
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    kijkVersie();
    document.addEventListener("visibilitychange", kijkVersie);
    return () => document.removeEventListener("visibilitychange", kijkVersie);
  }, [pad]);

  return null;
}
