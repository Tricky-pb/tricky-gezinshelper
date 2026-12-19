"use client";
import Link from "next/link";
import { GerechtenFilter } from "@/components/GerechtenFilter";
import { Hartje } from "@/components/Hartje";
import type { Gerecht } from "@/lib/gerechten/gerecht";

export function Gerechtenboek({ gerechten, glutenvrij }: { gerechten: Gerecht[]; glutenvrij: boolean }) {
  return (
    <GerechtenFilter
      gerechten={gerechten}
      glutenvrij={glutenvrij}
      actie={(g) => <Link href={`/gerechten/${g.id}`} aria-label={`Recept van ${g.naam}`} className="absolute inset-0 rounded-[22px]" />}
      knop={(g) => <Hartje id={g.id} naam={g.naam} favoriet={g.favoriet} className="relative z-1" />}
    />
  );
}
