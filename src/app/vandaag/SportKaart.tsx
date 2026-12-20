import Link from "next/link";
import { RingBeeld } from "@/components/Ring";
import { gedaan, ringRijen, weekTekst, type SportLid, type SportLog } from "@/lib/sport/sport";
import type { Streak } from "@/lib/sport/streak";

/** De sportringen van deze week en de stand van de streak; tik om naar Sport te gaan. */
export function SportKaart({ leden, logs, streak }: { leden: SportLid[]; logs: SportLog[]; streak: Streak }) {
  const { gewonnen, beloning, goed, dezeWeek } = streak;
  const heeftDoel = leden.some((l) => l.doel > 0);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-extrabold">Sport deze week</h2>
      <Link href="/sport" className="flex flex-col gap-3 rounded-3xl border border-line bg-card p-4">
        {ringRijen(leden).map((rij) => (
          <span key={rij[0].id} className="flex justify-evenly gap-2">
            {rij.map((l) => (
              <RingBeeld key={l.id} naam={l.naam} kleur={l.kleur} gedaan={gedaan(logs, l.id)} doel={l.doel} />
            ))}
          </span>
        ))}
        <span className="text-center font-bold">{heeftDoel ? weekTekst(leden, logs) : "Tik hier om een weekdoel in te stellen."}</span>
        {gewonnen ? (
          <span className="text-center font-bold text-accent">
            🎉 {gewonnen.emoji} {gewonnen.naam} is vrijgespeeld!
          </span>
        ) : (
          beloning && (
            <span className="text-center text-sm text-muted">
              🔥 {goed} van {beloning.weken} weken voor {beloning.emoji} {beloning.naam}
              {dezeWeek && " · deze week telt al mee"}
            </span>
          )
        )}
      </Link>
    </section>
  );
}
