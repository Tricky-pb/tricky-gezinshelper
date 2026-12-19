// Het hart-logo: vier kwadranten in de gezinskleuren met doorzichtige naden ertussen.
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true">
      <defs>
        <clipPath id="logo-hart">
          <path d="M100 172 C18 116 24 38 68 38 C86 38 96 48 100 60 C104 48 114 38 132 38 C176 38 182 116 100 172Z" />
        </clipPath>
      </defs>
      <g transform="translate(100 102) scale(1.15) translate(-100 -105)">
        <g clipPath="url(#logo-hart)">
          <rect x="0" y="0" width="96.5" height="101.5" fill="#4A90E2" />
          <rect x="103.5" y="0" width="96.5" height="101.5" fill="#E5509A" />
          <rect x="0" y="108.5" width="96.5" height="96.5" fill="#F28C28" />
          <rect x="103.5" y="108.5" width="96.5" height="96.5" fill="#1FA894" />
        </g>
      </g>
    </svg>
  );
}
