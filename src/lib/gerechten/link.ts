// Controle van een geplakte link. Pure functies, met tests.
import { BlockList, isIP } from "node:net";

const NIET_OPENBAAR = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) NIET_OPENBAAR.addSubnet(net, bits, "ipv4");
// IPv6: alleen 2000::/3 is openbaar, zonder de stukken waar een IPv4-adres in verstopt kan zitten.
const OPENBAAR6 = new BlockList();
OPENBAAR6.addSubnet("2000::", 3, "ipv6");
const NIET_OPENBAAR6 = new BlockList();
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) NIET_OPENBAAR6.addSubnet(net, bits, "ipv6");

/** Is dit IP-adres van het open internet, en dus niet van een thuis- of servernetwerk? */
export function isOpenbaarAdres(ip: string): boolean {
  const soort = isIP(ip);
  if (soort === 4) return !NIET_OPENBAAR.check(ip, "ipv4");
  return soort === 6 && OPENBAAR6.check(ip, "ipv6") && !NIET_OPENBAAR6.check(ip, "ipv6");
}

/** De eerste http(s)-link in wat iemand plakt (delen vanuit een app geeft vaak tekst rond de link), of null. */
export function leesLink(tekst: string): URL | null {
  const ruw = tekst.trim();
  const gevonden = /https?:\/\/[^\s<>"]+/i.exec(ruw)?.[0] ?? (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(ruw) ? `https://${ruw}` : null);
  const url = gevonden && URL.parse(gevonden);
  if (!url || url.username || url.password || url.port) return null;
  return url;
}
