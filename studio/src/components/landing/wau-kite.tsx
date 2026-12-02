// A standalone wau-kite illustration reused by the landing hero fallback
// and the demo proof level. Pure SVG, no client state.

export function WauKite({ width = 90 }: { width?: number }) {
  const height = (width / 90) * 110;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 90 110"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M45 0 L90 25 L45 100 L0 25 Z" fill="#2855E8" />
      <path d="M45 0 L90 25 L45 50 L0 25 Z" fill="#A78BFA" />
      <path d="M45 50 L90 25 M45 50 L0 25 M45 50 L45 100" stroke="#F1ECFF" strokeWidth="4" />
      <path d="M36 66 Q45 75 54 66" stroke="#FFB86B" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="38" cy="62" r="2.5" fill="#191936" />
      <circle cx="52" cy="62" r="2.5" fill="#191936" />
      <path d="M45 100 L38 128 M45 100 L50 132" stroke="#191936" strokeWidth="2.5" />
    </svg>
  );
}
