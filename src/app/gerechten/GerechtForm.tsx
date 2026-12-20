"use client";
// Formulier voor een gerecht: nieuw of aanpassen, ook een standaardgerecht.
import { useEffect, useState, useTransition, type SubmitEvent } from "react";
import Image from "next/image";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Sheet } from "@/components/Sheet";
import { gerechtOpslaan, gerechtWissen, terugNaarOrigineel } from "@/lib/gerechten/acties";
import { bewaarFoto } from "@/lib/gerechten/foto";
import { SOORTEN, SOORT_LIJST, type Gerecht } from "@/lib/gerechten/gerecht";

const veld = "mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base";

/** Een ingevuld voorstel voor een nieuw gerecht, bv. van een receptensite. */
export type Begin = Pick<Gerecht, "naam" | "ingredienten" | "stappen"> & { minuten: number | null; bron: string; foto: Foto | null };
type Foto = { bestand: Blob; url: string };

type Props = { gezinId: string; gerecht?: Gerecht; begin?: Begin };

/**
 * Next.js bewaart verlaten schermen (Activity), ook wat in een formulier getypt is. Begin daarom
 * opnieuw als je het scherm verlaat en als het gerecht intussen gewijzigd is.
 */
export function GerechtForm(props: Props) {
  const [beurt, setBeurt] = useState(0);
  useEffect(() => () => setBeurt((b) => b + 1), []);
  return <Formulier key={`${beurt} ${props.gerecht?.gewijzigd}`} {...props} />;
}

function Formulier({ gezinId, gerecht, begin }: Props) {
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState("");
  const [glutenvrij, setGlutenvrij] = useState(gerecht?.glutenvrij ?? false);
  const [nieuweFoto, setNieuweFoto] = useState<Foto | null>(begin?.foto ?? null);
  const [fotoWeg, setFotoWeg] = useState(false);
  const [wissen, setWissen] = useState(false);
  /** Gedeeld met andere gezinnen: jullie bewaren een eigen versie. */
  const standaard = !!gerecht && !gerecht.eigen;
  const toon = nieuweFoto?.url ?? (fotoWeg ? null : gerecht?.foto);

  useEffect(() => () => void (nieuweFoto && URL.revokeObjectURL(nieuweFoto.url)), [nieuweFoto]);

  function opslaan(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setFout("");
    start(async () => {
      try {
        if (nieuweFoto) form.set("foto", await bewaarFoto(gezinId, nieuweFoto.bestand));
        else if (fotoWeg) form.set("foto", "weg");
      } catch {
        return setFout("Deze foto kon ik niet bewaren. Probeer een andere foto, of sla op zonder foto.");
      }
      const uit = await gerechtOpslaan(form);
      if (uit?.fout) setFout(uit.fout);
    });
  }

  return (
    <form onSubmit={opslaan} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={gerecht?.id ?? ""} />
      {standaard && !gerecht.aangepast && <p className="text-muted">Wat je hier verandert, geldt alleen voor jullie gezin.</p>}
      <Card className="flex flex-col gap-4">
        <label className="font-bold">
          Naam
          <input name="naam" required maxLength={120} defaultValue={gerecht?.naam ?? begin?.naam} className={veld} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="font-bold">
            Soort
            <select name="soort" required defaultValue={gerecht?.soort ?? (begin ? "" : "veg")} className={`${veld} min-h-[50px]`}>
              {begin && (
                <option value="" disabled>
                  Kies…
                </option>
              )}
              {SOORT_LIJST.map((s) => (
                <option key={s} value={s}>
                  {SOORTEN[s].naam}
                  {s === "friet" ? " (friet)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="font-bold">
            Tijd (min)
            <input name="tijd" type="number" inputMode="numeric" min={1} max={1440} defaultValue={gerecht?.bereidingstijd_min ?? begin?.minuten ?? ""} className={veld} />
          </label>
        </div>
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-bg text-3xl">
            {toon ? <Image src={toon} alt="" width={80} height={80} unoptimized className="size-full object-cover" /> : "📷"}
          </span>
          <div className="flex flex-wrap gap-x-4">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-2xl border border-line px-4 font-bold has-focus-visible:outline-3 has-focus-visible:outline-accent">
              {toon ? "Foto vervangen" : "Foto kiezen"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const bestand = e.target.files?.[0];
                  e.target.value = "";
                  if (bestand) setNieuweFoto({ bestand, url: URL.createObjectURL(bestand) });
                }}
              />
            </label>
            {(standaard ? nieuweFoto : toon) && (
              <Button
                variant="tekst"
                onClick={() => {
                  setNieuweFoto(null);
                  setFotoWeg(!standaard);
                }}
              >
                {standaard ? "Toch niet" : "Foto weg"}
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <label className="font-bold">
          Ingrediënten <span className="font-normal text-muted">(één per lijn)</span>
          <textarea name="ingredienten" rows={7} defaultValue={(gerecht ?? begin)?.ingredienten.join("\n")} className={veld} />
        </label>
        <label className="font-bold">
          Bereiding <span className="font-normal text-muted">(één stap per lijn)</span>
          <textarea name="stappen" rows={7} defaultValue={(gerecht ?? begin)?.stappen.join("\n")} className={veld} />
        </label>
        <label className="font-bold">
          Bron <span className="font-normal text-muted">(mag leeg)</span>
          <input name="bron" maxLength={100} placeholder="bv. het kookboek van oma" defaultValue={gerecht?.bron ?? begin?.bron ?? ""} className={veld} />
        </label>
      </Card>

      <Card className="flex flex-col gap-4">
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" name="glutenvrij" checked={glutenvrij} onChange={(e) => setGlutenvrij(e.target.checked)} className="size-6 accent-(--accent)" />
          Glutenvrij
        </label>
        {!glutenvrij && (
          <label className="font-bold">
            Glutenvrij alternatief <span className="font-normal text-muted">(mag leeg)</span>
            <input name="alternatief" maxLength={300} placeholder="bv. pasta vervangen door rode linzenpasta" defaultValue={gerecht?.glutenvrij_alternatief ?? ""} className={veld} />
          </label>
        )}
      </Card>

      {fout && (
        <p role="alert" className="font-bold text-danger">
          {fout}
        </p>
      )}
      <Button type="submit" disabled={bezig}>
        {bezig ? "Bezig…" : "Opslaan"}
      </Button>

      {gerecht && (!standaard || gerecht.aangepast) && (
        <>
          <Button variant="tekst" className="text-danger" onClick={() => setWissen(true)}>
            {standaard ? "Terug naar origineel" : "Gerecht verwijderen"}
          </Button>
          <Sheet open={wissen} titel={standaard ? "Terug naar origineel?" : "Gerecht verwijderen?"} onSluit={() => setWissen(false)}>
            <p>
              {standaard ? (
                <>Jullie wijzigingen aan het recept verdwijnen voor het hele gezin. Een eigen foto blijft staan. Dit kan je niet ongedaan maken.</>
              ) : (
                <>
                  <strong>{gerecht.naam}</strong> verdwijnt voor het hele gezin. Dit kan je niet ongedaan maken.
                </>
              )}
            </p>
            <Button
              disabled={bezig}
              className="mt-5 w-full"
              onClick={() =>
                start(async () => {
                  const uit = await (standaard ? terugNaarOrigineel : gerechtWissen)(gerecht.id);
                  if (uit?.fout) {
                    setWissen(false);
                    setFout(uit.fout);
                  }
                })
              }
            >
              {bezig ? "Bezig…" : standaard ? "Ja, terug naar origineel" : "Ja, verwijderen"}
            </Button>
          </Sheet>
        </>
      )}
    </form>
  );
}
