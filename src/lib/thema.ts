// Het thema: "systeem" volgt het toestel, "light" en "dark" zijn een eigen keuze per toestel.
export type Thema = "systeem" | "light" | "dark";

export const THEMA_SLEUTEL = "thema";

export function leesThema(waarde: string | null | undefined): Thema {
  return waarde === "light" || waarde === "dark" ? waarde : "systeem";
}

/** Draait in <head>, vóór de eerste weergave (zie src/app/layout.tsx). */
export const THEMA_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEMA_SLEUTEL}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
