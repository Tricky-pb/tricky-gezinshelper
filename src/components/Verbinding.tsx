"use client";
import { useOffline } from "next/offline";
import { useEffect } from "react";

/** Meldt het als er geen internet is, en zet de service worker klaar (public/sw.js). */
export function Verbinding() {
  const offline = useOffline();

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        // Zonder service worker werkt de app gewoon, alleen niet zonder internet.
      });
    }
  }, []);

  return (
    <div role="status" className="sticky top-0 z-40">
      {offline && (
        <p className="bg-ink px-5 pb-2 text-center text-sm font-bold text-bg" style={{ paddingTop: "calc(env(safe-area-inset-top) + 8px)" }}>
          Geen internet. Wat je ziet kan verouderd zijn; wat je aantikt wordt bewaard zodra je weer verbinding hebt, als je de app open laat.
        </p>
      )}
    </div>
  );
}
