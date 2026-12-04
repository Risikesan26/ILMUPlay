// ---------------------------------------------------------------------------
// "Coming soon" game teasers for the landing page — each has its own visual
// identity, matching the style of the Wau Adventure artwork (inline SVG,
// no external assets). Rendered as locked preview cards; not clickable.
// ---------------------------------------------------------------------------

/** Silat Sprint — a fast runner through kampung rooftops. */
export function SilatSprintArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 180" className={className} role="img" aria-label="Silat Sprint teaser: a runner dashing across kampung rooftops at sunset">
      <rect width="320" height="180" fill="#2B2B55" />
      {/* Sunset */}
      <circle cx="250" cy="60" r="28" fill="#FFB86B" opacity="0.9" />
      {/* Distant rooftops */}
      <path d="M0 120 L40 100 L80 120 L120 95 L160 120 L200 100 L240 120 L280 98 L320 120 L320 180 L0 180 Z" fill="#191936" />
      {/* Foreground roofline the runner crosses */}
      <path d="M0 150 L60 135 L120 150 L180 132 L240 150 L320 140 L320 180 L0 180 Z" fill="#3A3A6E" />
      <rect y="150" width="320" height="8" fill="#A78BFA" opacity="0.3" />
      {/* The runner mid-leap (silat kick pose) */}
      <g transform="translate(140 100)">
        <circle cx="18" cy="8" r="7" fill="#FFB86B" />
        <rect x="10" y="16" width="16" height="20" rx="3" fill="#2855E8" />
        <path d="M26 18 L42 8 L44 14 L28 26 Z" fill="#2855E8" />
        <path d="M10 20 L-2 32 L1 36 L14 28 Z" fill="#2855E8" />
        <rect x="12" y="36" width="6" height="16" fill="#191936" />
        <path d="M22 36 L34 44 L32 48 L20 42 Z" fill="#A78BFA" />
      </g>
      {/* Speed dashes */}
      <path d="M70 90 L100 86 M60 105 L95 102 M250 90 L280 88" stroke="#A78BFA" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

/** Rafflesia Garden — puzzle platformer in a misty jungle. */
export function RafflesiaGardenArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 180" className={className} role="img" aria-label="Rafflesia Garden teaser: a glowing flower deep in a misty jungle">
      <rect width="320" height="180" fill="#1E2A44" />
      {/* Mist bands */}
      <rect y="40" width="320" height="18" fill="#E9EEFF" opacity="0.12" />
      <rect y="90" width="320" height="14" fill="#E9EEFF" opacity="0.1" />
      {/* Jungle canopy silhouettes */}
      <path d="M0 70 Q30 40 60 70 Q80 50 110 75 Q140 45 170 72 Q200 48 230 74 Q260 42 290 70 Q305 55 320 68 L320 180 L0 180 Z" fill="#183D32" opacity="0.85" />
      {/* The rafflesia — glowing focal flower */}
      <g transform="translate(160 118)">
        <circle cx="0" cy="0" r="34" fill="#E45858" opacity="0.25" />
        <circle cx="0" cy="0" r="24" fill="#D95D32" />
        <circle cx="0" cy="0" r="14" fill="#7A2E1C" />
        {/* Petal spots */}
        {[-18, 0, 18].map((x) => (
          <circle key={x} cx={x} cy={x === 0 ? -18 : -10} r="3.5" fill="#F3EBDD" opacity="0.85" />
        ))}
        <circle cx="0" cy="14" r="3.5" fill="#F3EBDD" opacity="0.85" />
      </g>
      {/* Ground ferns */}
      <path d="M40 180 Q50 150 44 130 M56 180 Q64 156 60 138" stroke="#183D32" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M260 180 Q268 152 262 132 M276 180 Q284 158 280 142" stroke="#183D32" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* Fireflies */}
      {[[60, 60], [270, 52], [230, 100], [90, 95]].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="2.5" fill="#E5B94B" opacity="0.8" />
      ))}
    </svg>
  );
}

/** Drone Batik — pilot a drone that paints batik patterns. */
export function DroneBatikArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 180" className={className} role="img" aria-label="Drone Batik teaser: a drone painting traditional batik patterns in the sky">
    <rect width="320" height="180" fill="#F1ECFF" />
    {/* Batik grid backdrop */}
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={i} d={`M${i * 40} 0 Q${i * 40 + 20} 90 ${i * 40} 180`} stroke="#A78BFA" strokeWidth="2" fill="none" opacity="0.4" />
    ))}
    {/* Traditional batik mega-mendung-inspired curves */}
    <path d="M0 130 Q40 100 80 128 Q120 100 160 128 Q200 100 240 128 Q280 100 320 128" stroke="#2855E8" strokeWidth="6" fill="none" opacity="0.35" />
    <path d="M0 150 Q40 124 80 148 Q120 124 160 148 Q200 124 240 148 Q280 124 320 148" stroke="#A78BFA" strokeWidth="4" fill="none" opacity="0.5" />
    {/* The drone */}
    <g transform="translate(150 60)">
      <rect x="-14" y="-6" width="28" height="12" rx="3" fill="#191936" />
      <rect x="-22" y="-14" width="16" height="5" rx="2" fill="#2855E8" />
      <rect x="6" y="-14" width="16" height="5" rx="2" fill="#2855E8" />
      <circle cx="-14" cy="-15" r="5" fill="none" stroke="#A78BFA" strokeWidth="2" opacity="0.7" />
      <circle cx="14" cy="-15" r="5" fill="none" stroke="#A78BFA" strokeWidth="2" opacity="0.7" />
      {/* Paint trail */}
      <path d="M0 8 Q-10 40 6 70 Q16 95 2 110" stroke="#FFB86B" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M-4 10 Q-16 44 0 72 Q10 96 -4 112" stroke="#D95D32" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
    </g>
    {/* Painted batik motifs appearing below the trail */}
    <g transform="translate(60 130)">
      <path d="M0 0 L10 -8 L20 0 L10 8 Z" fill="#2855E8" opacity="0.5" />
      <circle cx="40" cy="0" r="7" fill="none" stroke="#D95D32" strokeWidth="3" opacity="0.6" />
      <path d="M70 0 L80 -8 L90 0 L80 8 Z" fill="#E5B94B" opacity="0.7" />
    </g>
  </svg>
  );
}
