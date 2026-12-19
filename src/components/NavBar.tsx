"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { KLAAR, NAV_ITEMS, type NavHref } from "@/lib/navigatie";

const ICONEN: Record<NavHref, ReactNode> = {
  "/vandaag": <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10" />,
  "/menu": (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3.5" />
    </>
  ),
  "/taken": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8 12.3 2.8 2.8 5.5-5.6" />
    </>
  ),
  "/agenda": (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  "/sport": <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />,
};

type WeergaveProps = {
  actief: NavHref | null;
  /** Zonder onKies zijn het links; met onKies knoppen (voorbeeld op /stijl). */
  onKies?: (href: NavHref) => void;
  /** Welke knoppen te zien zijn. */
  items?: readonly (typeof NAV_ITEMS)[number][];
};

/** De zwevende onderbalk: de actieve knop is breder en toont zijn naam. */
export function NavBarWeergave({ actief, onKies, items = NAV_ITEMS }: WeergaveProps) {
  return (
    <nav
      aria-label="Hoofdmenu"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 px-3 pb-[calc(10px+env(safe-area-inset-bottom,0px))]"
    >
      <div
        className="pointer-events-auto mx-auto flex max-w-[440px] gap-0.5 rounded-[30px] border border-line bg-card p-1.5"
        style={{ boxShadow: "var(--schaduw)" }}
      >
        {items.map((item) => {
          const aan = item.href === actief;
          const props = {
            "aria-label": item.label,
            "aria-current": aan ? ("page" as const) : undefined,
            className: `flex min-h-12 min-w-11 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-3xl text-xs font-extrabold transition-[flex-grow] duration-200 ${
              aan ? "grow-[2.4] basis-0 text-accent" : "grow basis-0 text-muted"
            }`,
            style: aan ? { background: "color-mix(in srgb, var(--accent) 12%, var(--card))" } : undefined,
          };
          const inhoud = (
            <>
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                aria-hidden="true"
                className="shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {ICONEN[item.href]}
              </svg>
              {aan && <span>{item.naam}</span>}
            </>
          );
          return onKies ? (
            <button key={item.href} type="button" onClick={() => onKies(item.href)} {...props}>
              {inhoud}
            </button>
          ) : (
            <Link key={item.href} href={item.href} {...props}>
              {inhoud}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

const ITEMS = NAV_ITEMS.filter((i) => KLAAR.includes(i.href));

/** De onderbalk in de app, met alleen de schermen die al bestaan. Laat onderaan de pagina 96 px vrij (pb-24). */
export function NavBar({ actief }: { actief: NavHref }) {
  return <NavBarWeergave actief={actief} items={ITEMS} />;
}
