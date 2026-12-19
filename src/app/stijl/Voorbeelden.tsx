"use client";
// De interactieve voorbeelden van /stijl: het paneel en de onderbalk.
import { useState } from "react";
import { Button } from "@/components/Button";
import { NavBarWeergave } from "@/components/NavBar";
import { Sheet } from "@/components/Sheet";
import type { NavHref } from "@/lib/navigatie";

export function SheetVoorbeeld() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open het paneel</Button>
      <Sheet open={open} titel="Opties voor maandag" onSluit={() => setOpen(false)}>
        <div className="flex flex-col gap-3">
          <p className="text-muted">Sluit met de knop, met Escape of met een tik naast het paneel.</p>
          <Button variant="rand">Wissel dit gerecht</Button>
          <Button variant="rand">Kies zelf een gerecht</Button>
        </div>
      </Sheet>
    </>
  );
}

export function NavVoorbeeld() {
  const [actief, setActief] = useState<NavHref>("/vandaag");
  return <NavBarWeergave actief={actief} onKies={setActief} />;
}
