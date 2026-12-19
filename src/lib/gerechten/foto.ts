// Verkleint een foto in de browser en zet hem in de map van het gezin in Storage.
import { createClient } from "@/lib/supabase/client";

const MAX = 1000;

export async function verklein(bestand: Blob): Promise<Blob> {
  const beeld = await createImageBitmap(bestand);
  const schaal = Math.min(1, MAX / Math.max(beeld.width, beeld.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(beeld.width * schaal);
  canvas.height = Math.round(beeld.height * schaal);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // JPEG kent geen doorzichtig
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(beeld, 0, 0, canvas.width, canvas.height);
  beeld.close();
  return new Promise((ok, fout) =>
    canvas.toBlob((b) => (b ? ok(b) : fout(new Error("Geen afbeelding"))), "image/jpeg", 0.82),
  );
}

export function alsDataUrl(bestand: Blob): Promise<string> {
  return new Promise((ok, fout) => {
    const lezer = new FileReader();
    lezer.onload = () => ok(String(lezer.result));
    lezer.onerror = () => fout(lezer.error);
    lezer.readAsDataURL(bestand);
  });
}

/** Geeft het pad in de bucket terug. Door het verkleinen verdwijnen ook de locatiegegevens uit de foto. */
export async function bewaarFoto(gezinId: string, bestand: Blob): Promise<string> {
  const pad = `${gezinId}/${crypto.randomUUID()}.jpg`;
  const { error } = await createClient().storage.from("gerechten").upload(pad, await verklein(bestand), { contentType: "image/jpeg" });
  if (error) throw error;
  return pad;
}
