// Haalt een pagina of foto van een andere site op, zonder dat iemand zo bij interne adressen kan.
import "server-only";
import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { isOpenbaarAdres, leesLink } from "./link";

export class OphaalFout extends Error {}

const MAX_DOORSTUREN = 5;
const WACHTTIJD = 10_000;

// De controle gebeurt op het adres waarmee we echt verbinden, zodat DNS intussen niet kan veranderen.
const veiligeLookup: LookupFunction = (host, opties, klaar) => {
  lookup(host, { ...opties, all: true }, (fout, adressen) => {
    if (fout) return klaar(fout, "", 0);
    if (!adressen.length || !adressen.every((a) => isOpenbaarAdres(a.address))) return klaar(new OphaalFout("Geen openbaar adres"), "", 0);
    if (opties.all) return klaar(null, adressen);
    klaar(null, adressen[0].address, adressen[0].family);
  });
};

type Antwoord = { adres: string; type: string; inhoud: Buffer };

function eenKeer(url: URL, accept: string, maxBytes: number, stop: AbortSignal): Promise<Antwoord | { door: string }> {
  return new Promise((ok, mis) => {
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !isOpenbaarAdres(host)) return mis(new OphaalFout("Geen openbaar adres"));
    const vraag = (url.protocol === "https:" ? https : http).get(
      url,
      {
        lookup: veiligeLookup,
        signal: stop,
        headers: { accept, "accept-encoding": "gzip, br, deflate", "accept-language": "nl-BE,nl;q=0.9", "user-agent": "Mozilla/5.0 (compatible; RecipeImport/1.0)" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.destroy();
          return ok({ door: res.headers.location });
        }
        if (status !== 200) {
          res.destroy();
          return mis(new OphaalFout(`Status ${status}`));
        }
        const pak = { gzip: createGunzip, br: createBrotliDecompress, deflate: createInflate }[String(res.headers["content-encoding"])];
        const stroom = pak ? res.pipe(pak()) : res;
        const delen: Buffer[] = [];
        let totaal = 0;
        const faal = (e: Error) => {
          res.destroy();
          mis(e);
        };
        res.on("error", faal);
        stroom.on("error", faal);
        stroom.on("data", (d: Buffer) => {
          totaal += d.length;
          if (totaal > maxBytes) return faal(new OphaalFout("Te groot"));
          delen.push(d);
        });
        stroom.on("end", () => ok({ adres: url.href, type: res.headers["content-type"] ?? "", inhoud: Buffer.concat(delen) }));
      },
    );
    vraag.on("error", mis);
  });
}

export async function haalOp(adres: string, accept: string, maxBytes: number): Promise<Antwoord> {
  const stop = AbortSignal.timeout(WACHTTIJD);
  let url = leesLink(adres);
  for (let i = 0; url && i <= MAX_DOORSTUREN; i++) {
    const uit = await eenKeer(url, accept, maxBytes, stop);
    if (!("door" in uit)) return uit;
    const volgende = URL.parse(uit.door, url);
    url = volgende && leesLink(volgende.href);
  }
  throw new OphaalFout("Geen geldige link");
}
