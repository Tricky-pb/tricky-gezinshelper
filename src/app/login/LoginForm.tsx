"use client";
// Inlogformulier: e-mailadres, en dan een mail met een inloglink.
import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "@/lib/supabase/auth";

const begin: LoginState = { status: "idle" };

export function LoginForm({ next, linkFout }: { next: string; linkFout: boolean }) {
  const [state, action, bezig] = useActionState(sendMagicLink, begin);

  if (state.status === "sent") {
    return (
      <div className="rounded-3xl border border-line bg-card p-6" role="status">
        <p className="text-lg font-bold">Check je mail</p>
        <p className="mt-2 text-muted">
          We stuurden een inloglink naar <strong className="text-ink">{state.email}</strong>. Open de mail in
          deze browser en tik op de link. De mail is in het Engels en komt van Supabase.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3 rounded-3xl border border-line bg-card p-6">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="font-bold">
        Je e-mailadres
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        placeholder="jij@voorbeeld.be"
        defaultValue={state.email}
        className="min-h-11 rounded-xl border border-line bg-bg px-4 text-base outline-none focus:border-accent"
      />
      <button
        type="submit"
        disabled={bezig}
        className="min-h-11 rounded-xl bg-accent px-4 font-bold text-on-accent disabled:opacity-60"
      >
        {bezig ? "Bezig…" : "Stuur mij een inloglink"}
      </button>
      {state.status === "error" && (
        <p className="text-sm text-danger" role="alert">
          {state.message}
        </p>
      )}
      {linkFout && state.status === "idle" && (
        <p className="text-sm text-danger" role="alert">
          Die inloglink werkt niet (meer). Vraag een nieuwe aan, en open hem in deze browser.
        </p>
      )}
    </form>
  );
}
