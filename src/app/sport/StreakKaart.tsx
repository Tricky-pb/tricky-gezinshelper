import { Card } from "@/components/Card";
import { streakTekst, type Streak } from "@/lib/sport/streak";

/** De streak: een vlam per gehaalde week, en hoe ver de beloning nog is. */
export function StreakKaart({ streak, week }: { streak: Streak; week: string }) {
  const { beloning, goed, gemist, maxGemist, reeks, bericht, beste } = streak;
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-lg font-extrabold">🔥 Sportstreak</h2>
      {bericht && (
        <p role="status" className="rounded-2xl p-3 font-bold" style={{ background: "var(--vlees)", color: "var(--vlees-tekst)" }}>
          {bericht}
        </p>
      )}
      {beloning && (
        <>
          <p className="font-bold">
            {beloning.emoji} {beloning.naam}: {Math.min(goed, beloning.weken)} van {beloning.weken} weken
          </p>
          <div role="img" aria-label={`${goed} van ${beloning.weken} weken gehaald`} className="h-3 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (goed / beloning.weken) * 100)}%` }} />
          </div>
        </>
      )}
      {reeks.length > 0 && (
        <ol className="flex flex-wrap gap-1.5 text-2xl leading-none">
          {reeks.map((ok, i) => (
            <li key={i} role="img" aria-label={`Week ${i + 1}: ${ok ? "gehaald" : "gemist"}`} className={ok ? "" : "opacity-40 grayscale"}>
              {ok ? "🔥" : "💨"}
            </li>
          ))}
        </ol>
      )}
      <p className="text-sm text-muted">
        {streakTekst(streak, week)} {gemist > 0 && `${gemist} van ${maxGemist} missers gebruikt. `}
        {beste > 0 && `Beste reeks: ${beste} ${beste === 1 ? "week" : "weken"}.`}
      </p>
    </Card>
  );
}
