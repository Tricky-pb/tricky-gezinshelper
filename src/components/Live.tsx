"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { tabel: "weekmenu" | "winkellijst_items" | "taken" | "activiteiten" | "sport_logs" | "streaks"; gezinId: string };

/**
 * Ververst het scherm als iemand van het gezin iets wijzigt in de tabel (Supabase Realtime, met RLS).
 * Een gsm verbreekt de verbinding als het scherm uitgaat; daarom ook verversen bij terugkomen.
 */
export function Live({ tabel, gezinId }: Props) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let klok: ReturnType<typeof setTimeout> | undefined;
    let weg = false;
    let eerder = false;
    const ververs = () => {
      clearTimeout(klok);
      klok = setTimeout(() => router.refresh(), 250); // een nieuw voorstel geeft zeven meldingen tegelijk
    };

    const kanaal = supabase
      .channel(`${tabel}:${gezinId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: tabel, filter: `gezin_id=eq.${gezinId}` }, ververs);
    // Eerst het login-token doorgeven: zonder token laat RLS geen enkele melding door.
    supabase.realtime.setAuth().then(() => {
      if (weg) return;
      kanaal.subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        if (eerder) ververs(); // opnieuw verbonden: misschien iets gemist
        eerder = true;
      });
    });

    const zichtbaar = () => document.visibilityState === "visible" && ververs();
    document.addEventListener("visibilitychange", zichtbaar);
    return () => {
      weg = true;
      clearTimeout(klok);
      document.removeEventListener("visibilitychange", zichtbaar);
      supabase.removeChannel(kanaal);
    };
  }, [router, tabel, gezinId]);

  return null;
}
