// De sporticoontjes uit design/gezinshelper.html, gekozen op de naam van de sport.
import type { ReactNode } from "react";

const ICONEN: [RegExp, ReactNode][] = [
  [
    /cross/i,
    <>
      <circle cx="12" cy="15" r="3" />
      <path d="M4 20h16M7 20l8-10M15 10l2-5M9 20l1-5" />
    </>,
  ],
  [
    /rug/i,
    <>
      <circle cx="5" cy="9" r="1.6" />
      <path d="M7 11q5-5 10 0M7 11v7M17 11v7M3 19h18" />
    </>,
  ],
  [
    /badminton/i,
    <>
      <ellipse cx="9" cy="9" rx="4" ry="5.5" transform="rotate(-40 9 9)" />
      <path d="M12 13l7 7" />
      <circle cx="18" cy="5" r="1.2" />
      <path d="M18 6.5l-1.5 3M19.3 5.8l1.8 2.6" />
    </>,
  ],
  [
    /dans/i,
    <>
      <circle cx="12" cy="4" r="1.7" />
      <path d="M12 6v7M12 8L7 5M12 8l5-2M12 13l-4 7M12 13l5 4 2 3" />
    </>,
  ],
  [
    /roei/i,
    <>
      <circle cx="11" cy="6" r="1.7" />
      <path d="M11 8v6M11 10l6 2M3 17q9 5 18 0M4 9l13 9" />
    </>,
  ],
  [
    /wandel/i,
    <>
      <circle cx="13" cy="4" r="1.7" />
      <path d="M13 6l-2 7M13 8l-3 3M13 8l3 3M11 13l-3 7M11 13l4 3-1 4" />
    </>,
  ],
  [
    /fiets/i,
    <>
      <circle cx="6" cy="16" r="4" />
      <circle cx="18" cy="16" r="4" />
      <path d="M6 16l4-7h5l3 7M10 9l3 7H6M15 9l-1-2h2M9 8h2" />
    </>,
  ],
  [
    /box|boks/i,
    <>
      <path d="M8 4h7a4 4 0 0 1 4 4v4a5 5 0 0 1-5 5h-4a3 3 0 0 1-3-3z" />
      <path d="M8 17v4h8v-4" />
    </>,
  ],
  [
    /ping/i,
    <>
      <circle cx="10" cy="9" r="5" />
      <path d="M13.5 12.5L19 19" />
      <circle cx="19" cy="5" r="1.4" fill="currentColor" />
    </>,
  ],
  [
    /(?:)/i,
    <>
      <path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12" />
    </>,
  ],
];

export function SportIcoon({ naam }: { naam: string }) {
  return (
    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-black">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {ICONEN.find(([patroon]) => patroon.test(naam))![1]}
      </svg>
    </span>
  );
}
