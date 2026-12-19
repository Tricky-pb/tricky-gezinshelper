"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./Button";

type Props = { open: boolean; titel: string; onSluit: () => void; children: ReactNode };

/** Paneel dat van onder opent. <dialog> regelt de focus, Escape en de rest van de pagina. */
export function Sheet({ open, titel, onSluit, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titelId = useId();

  useEffect(() => {
    const dialoog = ref.current;
    if (!dialoog) return;
    if (open && !dialoog.open) dialoog.showModal();
    if (!open && dialoog.open) dialoog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titelId}
      onClose={onSluit}
      // Een tik naast het paneel komt op de <dialog> zelf terecht.
      onClick={(e) => e.target === e.currentTarget && onSluit()}
      className="sheet mx-auto mb-0 mt-auto max-h-[88dvh] w-full max-w-[520px] overflow-auto rounded-t-3xl bg-card text-ink"
    >
      <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
        <div className="mb-4 flex items-center gap-3">
          <h2 id={titelId} className="min-w-0 flex-1 text-lg font-extrabold">
            {titel}
          </h2>
          <Button variant="rand" onClick={onSluit}>
            Sluiten
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
