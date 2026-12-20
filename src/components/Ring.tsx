type Beeld = { naam: string; kleur: number; gedaan: number; doel: number };

const R = 30;
const OMTREK = 2 * Math.PI * R;

/** Ring die volloopt tot het weekdoel, met de naam eronder. Zonder doel staat alleen het aantal er. */
export function RingBeeld({ naam, kleur, gedaan, doel }: Beeld) {
  const vol = doel > 0 && gedaan >= doel;
  const deel = doel > 0 ? Math.min(1, gedaan / doel) : 0;
  return (
    <span
      role="img"
      aria-label={`${naam}: ${doel ? `${gedaan} van ${doel} keer gesport${vol ? ", doel gehaald" : ""}` : `${gedaan} keer gesport, geen doel`}`}
      className="flex w-full max-w-16 min-w-0 flex-col items-center gap-1"
    >
      <span className="relative grid aspect-square w-full place-items-center">
        <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" aria-hidden="true" fill="none" strokeWidth="8">
          <circle cx="36" cy="36" r={R} stroke="var(--line)" />
          {deel > 0 && (
            <circle cx="36" cy="36" r={R} stroke={`var(--lid-${kleur % 4}-fel)`} strokeLinecap="round" strokeDasharray={`${deel * OMTREK} ${OMTREK}`} className="transition-[stroke-dasharray] duration-300" />
          )}
        </svg>
        <span className="relative text-lg font-extrabold">{vol ? "✓" : doel ? `${gedaan}/${doel}` : gedaan || "–"}</span>
      </span>
      <span className="w-full truncate text-center text-sm font-bold tracking-tight">{naam}</span>
    </span>
  );
}

/** Ring als knop, om een gezinslid te kiezen. */
export function Ring({ gekozen, onKies, ...beeld }: Beeld & { gekozen: boolean; onKies: () => void }) {
  return (
    <button type="button" aria-pressed={gekozen} onClick={onKies} className={`flex min-w-0 max-w-20 flex-1 justify-center rounded-2xl border-2 px-0.5 py-1.5 ${gekozen ? "border-accent" : "border-transparent"}`}>
      <RingBeeld {...beeld} />
    </button>
  );
}
