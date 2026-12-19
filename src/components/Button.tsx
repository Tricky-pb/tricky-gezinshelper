import type { ComponentProps } from "react";

type Variant = "primair" | "rand" | "tekst";

const VARIANTEN: Record<Variant, string> = {
  primair: "min-h-12 bg-accent text-on-accent font-extrabold",
  rand: "min-h-11 border border-line bg-card font-bold",
  tekst: "min-h-11 font-bold text-muted underline underline-offset-4",
};

/** Klassen van een knop, ook voor een <Link> of <a> die er als een knop uitziet. */
export function knopKlasse(variant: Variant = "primair", extra = "") {
  return `inline-flex min-w-11 items-center justify-center gap-2 rounded-2xl px-4 text-base disabled:opacity-60 ${VARIANTEN[variant]} ${extra}`;
}

export function Button({
  variant = "primair",
  className = "",
  type = "button",
  ...rest
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={knopKlasse(variant, className)} {...rest} />;
}
