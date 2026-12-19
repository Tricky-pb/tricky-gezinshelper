import type { ReactNode } from "react";
import Link from "next/link";

type Props = { titel?: string; terug?: { href: string; naam: string }; children?: ReactNode };

/** Kop van een scherm: terugknop, titel en rechts een knop. */
export function Kop({ titel, terug, children }: Props) {
  return (
    <header className="flex flex-col gap-1">
      {terug && (
        <Link href={terug.href} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start pr-3 font-bold text-muted">
          <span aria-hidden="true">‹</span> {terug.naam}
        </Link>
      )}
      {titel && (
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold leading-tight">{titel}</h1>
          {children}
        </div>
      )}
    </header>
  );
}
