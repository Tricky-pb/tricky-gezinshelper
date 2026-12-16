// Het hart-logo met het woordmerk "TRICKY / GEZINSHELPER" (Chakra Petch). Volledige huisstijl: stap 1.9.
import { Logo } from "./Logo";

export function Woordmerk() {
  return (
    <div className="flex items-center gap-3">
      <Logo size={44} />
      <p className="font-display leading-none">
        <span className="block text-xs font-semibold tracking-[0.35em] text-muted">TRICKY</span>
        <span className="block text-2xl font-bold tracking-wide text-accent">GEZINSHELPER</span>
      </p>
    </div>
  );
}
