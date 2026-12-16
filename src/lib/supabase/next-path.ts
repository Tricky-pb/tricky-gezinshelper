// Waar je na het inloggen naartoe gaat. Alleen een pad binnen de app, nooit
// een ander domein (geen "//evil.com" of "https://…"), anders naar "/".
export function veiligNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
