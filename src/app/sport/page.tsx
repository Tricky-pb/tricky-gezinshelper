import type { Metadata } from "next";
import { Suspense } from "react";
import { Kop } from "@/components/Kop";
import { Live } from "@/components/Live";
import { NavBar } from "@/components/NavBar";
import { periode, plusDagen, vandaag } from "@/lib/datum";
import { eisGezin } from "@/lib/gezin/server";
import { maandagVan } from "@/lib/planning/taken";
import { getSporten, getSportLeden, getSportLogs, getSportPlanning, getStreak } from "@/lib/sport/server";
import { weekGehaald } from "@/lib/sport/sport";
import { streakMetWeek } from "@/lib/sport/streak";
import { Beloningen } from "./Beloningen";
import { Sport } from "./Sport";
import { StreakKaart } from "./StreakKaart";

export const metadata: Metadata = { title: "Sport · Tricky Gezinshelper" };

async function Inhoud() {
  const ctx = await eisGezin();
  const nu = vandaag();
  const week = maandagVan(nu);
  const [{ leden, ikId }, sporten, logs, planning, { streak: afgesloten, beloningen }] = await Promise.all([
    getSportLeden(ctx),
    getSporten(ctx),
    getSportLogs(ctx, week),
    getSportPlanning(ctx, week, plusDagen(week, 13)),
    getStreak(ctx, week),
  ]);
  const streak = streakMetWeek(afgesloten, weekGehaald(leden, logs), week);
  return (
    <>
      <Live tabel={["sport_logs", "sport_planning", "streaks"]} gezinId={ctx.gezin.id} />
      <p className="-mt-3 text-muted">Deze week · {periode(week, plusDagen(week, 6))}</p>
      {streak.gewonnen && <Beloningen streak={streak} beloningen={beloningen} />}
      <Sport leden={leden} sporten={sporten} logs={logs} planning={planning} ikId={ikId} week={week} vandaag={nu} />
      {!streak.gewonnen && (
        <>
          <StreakKaart streak={streak} week={week} />
          <Beloningen streak={streak} beloningen={beloningen} />
        </>
      )}
    </>
  );
}

export default function SportPage() {
  return (
    <main className="flex flex-col gap-5 pb-24">
      <Kop titel="Sport" />
      <Suspense fallback={<p className="text-muted">Even laden…</p>}>
        <Inhoud />
      </Suspense>
      <NavBar actief="/sport" />
    </main>
  );
}
