import { initialen } from "@/lib/gezin/initialen";

type Props = {
  naam: string;
  /** 0 blauw, 1 roze, 2 oranje, 3 turquoise */
  kleur: number;
  size?: number;
  /** Alle namen van het gezin: bij dezelfde beginletter komen er twee letters. */
  alleNamen?: readonly string[];
  /** Zet aan als de naam er al naast staat, zodat een schermlezer hem niet twee keer leest. */
  decoratief?: boolean;
};

/** Rondje in de gezinskleur met de beginletter. */
export function Avatar({ naam, kleur, size = 40, alleNamen, decoratief = false }: Props) {
  const tekst = initialen(naam, alleNamen);
  return (
    <span
      {...(decoratief ? { "aria-hidden": true } : { role: "img", "aria-label": naam })}
      className="inline-grid shrink-0 place-items-center rounded-full border-2 border-card font-extrabold leading-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * (tekst.length > 1 ? 0.36 : 0.44)),
        background: `var(--lid-${((kleur % 4) + 4) % 4}-fel)`,
        color: "#14201a",
      }}
    >
      {tekst}
    </span>
  );
}

/** Avatars die half over elkaar liggen, bv. wie een taak doet. */
export function AvatarStapel({ leden, size = 30 }: { leden: { naam: string; kleur: number }[]; size?: number }) {
  const namen = leden.map((l) => l.naam);
  return (
    <span className="inline-flex shrink-0 [&>*+*]:-ml-2">
      {leden.map((l, i) => (
        <Avatar key={`${l.naam}-${i}`} {...l} size={size} alleNamen={namen} />
      ))}
    </span>
  );
}
