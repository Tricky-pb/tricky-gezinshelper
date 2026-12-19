/** Zwevende plusknop, boven de onderbalk. Laat onderaan de pagina genoeg vrij (pb-44). */
export function PlusKnop({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom,0px))] z-10 mx-auto flex max-w-[520px] justify-end px-5">
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="pointer-events-auto grid size-15 place-items-center rounded-full bg-accent text-on-accent"
        style={{ boxShadow: "var(--schaduw)" }}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>
  );
}
