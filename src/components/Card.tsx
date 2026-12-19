import type { ComponentProps } from "react";

/** Kaart met afgeronde hoeken op de kaartkleur. */
export function Card({ className = "", ...rest }: ComponentProps<"section">) {
  return <section className={`rounded-3xl border border-line bg-card p-5 ${className}`} {...rest} />;
}
