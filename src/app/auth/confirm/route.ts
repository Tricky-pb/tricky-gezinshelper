// De link uit de mail komt hier binnen.
// - Standaardmail van Supabase: ?next=…&code=… (PKCE). Werkt alleen in de browser waar je de mail vroeg.
// - Eigen mail (supabase/templates, met eigen SMTP): ?next=…&token_hash=…&type=email. Werkt overal.
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { veiligNext } from "@/lib/supabase/next-path";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = veiligNext(searchParams.get("next"));

  if ((tokenHash && type) || code) {
    const supabase = await createClient();
    const { error } = tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : await supabase.auth.exchangeCodeForSession(code!);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }

  const fout = new URL("/login", request.url);
  fout.searchParams.set("fout", "link");
  if (next !== "/") fout.searchParams.set("next", next);
  return NextResponse.redirect(fout);
}
