"use client";
import { GerechtenFilter } from "@/components/GerechtenFilter";
import { Hartje } from "@/components/Hartje";
import type { Gerecht } from "@/lib/gerechten/gerecht";

export function Gerechtenboek({ gerechten, glutenvrij }: { gerechten: Gerecht[]; glutenvrij: boolean }) {
  return (
    <GerechtenFilter
      gerechten={gerechten}
      glutenvrij={glutenvrij}
      actie={() => null}
      knop={(g) => <Hartje id={g.id} naam={g.naam} favoriet={g.favoriet} className="relative z-1" />}
    />
  );
}
