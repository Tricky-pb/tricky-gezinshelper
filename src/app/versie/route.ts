/** De versie die nu online staat. Een open app vergelijkt ze met de versie waarmee ze geladen is. */
export function GET() {
  return new Response(process.env.VERSIE, { headers: { "Cache-Control": "no-store" } });
}
