"use client";

import { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Inline SVG artwork — gives ILMUplay a real illustrated identity without
// external image assets, and stays crisp on every screen.
// ---------------------------------------------------------------------------

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      role="img"
      aria-label="ILMUplay logo"
      className="shrink-0"
    >
      {/* Minimalist geometric Wau-Play emblem: crescent tail + split swept play wing */}
      <path
        d="M14.6 7.5 C2.1 10.5 2.1 29.5 14.6 32.5 C8.4 27 8.4 13 14.6 7.5 Z"
        fill="#2BBFA3"
      />
      <path
        d="M12.8 18.8 C13 14.2 14.6 10.8 17.2 8.5 C24.1 10.8 30.1 14.5 34.8 18.8 Z"
        fill="#F4711C"
      />
      <path
        d="M12.8 21.2 L34.8 21.2 C30.1 25.5 24.1 29.2 17.2 31.5 C14.6 29.2 13 25.8 12.8 21.2 Z"
        fill="#FFC93C"
      />
    </svg>
  );
}

export function WauArt({
  className = "",
  preserveAspectRatio,
}: {
  className?: string;
  preserveAspectRatio?: string;
}) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio={preserveAspectRatio} className={className} role="img" aria-label="Wau Adventure artwork: a traditional Malaysian kite flying over hills">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E9EEFF" />
          <stop offset="100%" stopColor="#F7F8FC" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="18" fill="url(#sky)" />
      <circle cx="270" cy="38" r="18" fill="#FFB86B" opacity="0.85" />
      <path d="M0 150 Q40 118 80 140 T160 138 T240 142 T320 128 V200 H0 Z" fill="#22A06B" opacity="0.25" />
      <path d="M0 165 Q60 138 120 158 T240 156 T320 148 V200 H0 Z" fill="#22A06B" opacity="0.4" />
      {/* Wau kite */}
      <g transform="translate(140 42)">
        <path d="M40 0 L80 22 L40 100 L0 22 Z" fill="#2855E8" />
        <path d="M40 0 L80 22 L40 44 L0 22 Z" fill="#A78BFA" />
        <path d="M40 44 L80 22 M40 44 L0 22 M40 44 L40 100" stroke="#F1ECFF" strokeWidth="3" />
        <path d="M32 58 Q40 66 48 58" stroke="#FFB86B" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M40 100 L34 128 M40 100 L44 132" stroke="#191936" strokeWidth="2" />
        <circle cx="40" cy="70" r="4" fill="#FFB86B" />
      </g>
      {/* Coins */}
      <circle cx="60" cy="80" r="8" fill="#FFB86B" />
      <circle cx="60" cy="80" r="4" fill="#FFF3E2" />
      <circle cx="250" cy="90" r="8" fill="#FFB86B" />
      <circle cx="250" cy="90" r="4" fill="#FFF3E2" />
      {/* Obstacle: tower */}
      <rect x="218" y="120" width="18" height="46" rx="4" fill="#A78BFA" />
      <rect x="222" y="112" width="10" height="12" rx="3" fill="#2855E8" />
      {/* Clouds */}
      <g fill="#FFFFFF">
        <ellipse cx="80" cy="36" rx="22" ry="10" />
        <ellipse cx="98" cy="32" rx="16" ry="9" />
        <ellipse cx="200" cy="24" rx="18" ry="8" />
      </g>
    </svg>
  );
}

/** Wau Adventure hero scene — a wider, richer panorama for the featured
 *  game world: layered paddy terraces, kampung roofs, a big wau bulan and
 *  drifting coins, in the same flat-illustration style as the card art. */
export function WauHeroArt({
  className = "",
  preserveAspectRatio,
}: {
  className?: string;
  preserveAspectRatio?: string;
}) {
  return (
    <svg viewBox="0 0 480 280" preserveAspectRatio={preserveAspectRatio} className={className} role="img" aria-label="Wau Adventure world: a wau bulan kite soaring above paddy terraces and kampung rooftops">
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BFE0FF" />
          <stop offset="70%" stopColor="#FFF4D6" />
          <stop offset="100%" stopColor="#FFE7BE" />
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#hero-sky)" />
      {/* sun with soft rings */}
      <circle cx="392" cy="52" r="30" fill="#FFC93C" opacity="0.3" />
      <circle cx="392" cy="52" r="21" fill="#FFC93C" />
      {/* clouds */}
      <g fill="#FFFFFF" opacity="0.9">
        <ellipse cx="70" cy="44" rx="26" ry="11" />
        <ellipse cx="92" cy="38" rx="18" ry="9" />
        <ellipse cx="210" cy="26" rx="20" ry="8" />
      </g>
      <g fill="#FFFFFF" opacity="0.65">
        <ellipse cx="330" cy="90" rx="22" ry="8" />
        <ellipse cx="128" cy="98" rx="16" ry="7" />
      </g>
      {/* distant mountains */}
      <path d="M0 150 Q80 108 160 142 Q240 100 320 138 Q400 112 480 146 V280 H0 Z" fill="#8FB6A3" opacity="0.5" />
      {/* kampung rooftops on the mid ridge */}
      <g>
        <path d="M36 152 Q50 138 64 152 L64 156 L36 156 Z" fill="#C95510" />
        <path d="M84 150 Q96 139 108 150 L108 154 L84 154 Z" fill="#C95510" />
        <path d="M124 154 Q138 140 152 154 L152 158 L124 158 Z" fill="#B5511D" />
        <rect x="42" y="156" width="16" height="10" fill="#E8C89A" />
        <rect x="90" y="154" width="12" height="8" fill="#E8C89A" />
        <rect x="130" y="158" width="14" height="9" fill="#DDBA88" />
      </g>
      {/* paddy terraces — layered greens with winding rows */}
      <path d="M0 172 Q120 158 240 172 Q360 186 480 170 V280 H0 Z" fill="#2BBFA3" />
      <path d="M0 196 Q120 184 240 198 Q360 210 480 196 V280 H0 Z" fill="#22A98F" />
      <path d="M0 224 Q120 214 240 226 Q360 236 480 224 V280 H0 Z" fill="#1E9078" />
      <g stroke="#7FD9C4" strokeWidth="2.5" fill="none" opacity="0.7">
        <path d="M10 182 Q140 170 260 182 Q380 192 470 180" />
        <path d="M6 206 Q140 196 260 208 Q380 218 474 206" />
        <path d="M8 232 Q140 224 260 234 Q380 242 472 232" />
        <path d="M6 254 Q140 248 260 256 Q380 262 470 254" />
      </g>
      {/* palms at the edge */}
      <g>
        <path d="M430 236 Q428 200 432 176" stroke="#1E7A62" strokeWidth="5" fill="none" />
        <path d="M432 176 Q406 166 398 178 Q414 182 432 180 M432 176 Q458 164 466 176 Q450 182 432 180 M432 176 Q424 152 410 150 Q422 162 432 180 M432 176 Q442 150 456 150 Q444 162 432 180" fill="#2BBFA3" />
      </g>
      <g>
        <path d="M28 244 Q26 218 29 198" stroke="#1E7A62" strokeWidth="4" fill="none" />
        <path d="M29 198 Q8 190 2 200 Q14 203 29 201 M29 198 Q50 190 56 200 Q44 203 29 201 M29 198 Q23 178 12 176 Q22 186 29 201" fill="#26AF95" />
      </g>
      {/* the great wau bulan — hero kite */}
      <g transform="translate(150 34)">
        <path d="M60 0 L120 33 L60 150 L0 33 Z" fill="#2D6BFF" />
        <path d="M60 0 L120 33 L60 66 L0 33 Z" fill="#6FA0FF" />
        <path d="M60 66 L120 33 M60 66 L0 33 M60 66 L60 150" stroke="#F9F1E3" strokeWidth="4" />
        {/* crescent-moon face — wau bulan signature */}
        <path d="M60 24 A16 16 0 1 0 60 56 A12 16 0 1 1 60 24 Z" fill="#FFC93C" />
        <circle cx="47" cy="40" r="3.5" fill="#1B2440" />
        {/* tail ribbons */}
        <path d="M60 150 Q48 178 40 208 M60 150 Q62 184 56 214" stroke="#1B2440" strokeWidth="2.5" fill="none" />
        <path d="M40 208 Q34 216 38 224 Q44 218 40 208 Z M56 214 Q50 222 54 230 Q60 224 56 214 Z" fill="#F4711C" />
      </g>
      {/* drifting coins */}
      <g>
        <circle cx="300" cy="96" r="10" fill="#FFC93C" stroke="#C95510" strokeWidth="2" />
        <path d="M300 92 L301.2 94.6 L304 94.8 L301.9 96.7 L302.5 99.4 L300 98 L297.5 99.4 L298.1 96.7 L296 94.8 L298.8 94.6 Z" fill="#F4711C" />
        <circle cx="86" cy="130" r="8" fill="#FFC93C" stroke="#C95510" strokeWidth="1.8" />
        <circle cx="86" cy="130" r="3" fill="#F4711C" />
        <circle cx="252" cy="58" r="7" fill="#FFC93C" stroke="#C95510" strokeWidth="1.6" opacity="0.9" />
      </g>
      {/* birds */}
      <g stroke="#1B2440" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6">
        <path d="M330 40 Q336 34 342 40 Q348 34 354 40" />
        <path d="M362 58 Q366 54 370 58 Q374 54 378 58" />
      </g>
    </svg>
  );
}

export function GameArt({
  thumbnail,
  className = "",
  preserveAspectRatio,
}: {
  thumbnail: string;
  className?: string;
  preserveAspectRatio?: string;
}) {
  switch (thumbnail) {
    case "wau":
      return <WauArt className={className} preserveAspectRatio={preserveAspectRatio} />;
    case "rimba":
      return <RimbaArt className={className} preserveAspectRatio={preserveAspectRatio} />;
    case "penang":
      return <PenangArt className={className} preserveAspectRatio={preserveAspectRatio} />;
    default:
      return (
        <svg viewBox="0 0 320 200" preserveAspectRatio={preserveAspectRatio} className={className} aria-hidden="true">
          <rect width="320" height="200" rx="18" fill="#F1ECFF" />
        </svg>
      );
  }
}

// ---------------------------------------------------------------------------
// Malaysian adventure collection — each game has its own scene, palette and
// atmosphere, drawn in one consistent flat-illustration style.
// ---------------------------------------------------------------------------

/** Kampung Quest — wooden stilt houses, a river, a footbridge, paddy fields. */
export function KampungArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Kampung Quest artwork: a traditional Malaysian village with wooden stilt houses above a river and paddy fields">
      <defs>
        <linearGradient id="kampung-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE9C7" />
          <stop offset="100%" stopColor="#FDE3B3" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="18" fill="url(#kampung-sky)" />
      {/* late-afternoon sun */}
      <circle cx="56" cy="44" r="22" fill="#F0A93C" />
      {/* distant hills */}
      <path d="M0 120 Q70 88 150 112 T320 104 V200 H0 Z" fill="#C98A3B" opacity="0.3" />
      {/* paddy rows (right) */}
      <g>
        <path d="M180 150 Q250 140 320 152 V200 H180 Z" fill="#3F8F4A" />
        <path d="M190 158 Q260 148 320 160 M200 170 Q265 160 320 174 M188 184 Q255 174 320 188" stroke="#2F7038" strokeWidth="3" fill="none" />
      </g>
      {/* river */}
      <path d="M0 162 Q60 150 120 164 Q80 176 0 186 Z" fill="#5FA8C9" />
      <path d="M20 170 Q55 162 90 172 M45 178 Q70 172 100 180" stroke="#BFE3F2" strokeWidth="2" fill="none" />
      {/* footbridge over the river */}
      <path d="M96 158 Q140 146 176 156" stroke="#8A5A2B" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M108 156 L104 172 M136 149 L134 168 M162 152 L162 170" stroke="#6E4520" strokeWidth="3" />
      {/* stilt house (main, left) */}
      <g>
        {/* roof — steep kampung profile with ridge ornament */}
        <path d="M40 96 Q84 60 128 96 L128 102 L40 102 Z" fill="#B0402E" />
        <path d="M78 66 L84 60 L90 66 L84 74 Z" fill="#B0402E" />
        {/* walls on stilts */}
        <rect x="56" y="102" width="56" height="34" fill="#D9A65A" />
        <rect x="56" y="102" width="56" height="34" fill="none" stroke="#A8763B" strokeWidth="2" />
        {/* window with cross lattice */}
        <rect x="70" y="110" width="20" height="14" fill="#6E4520" />
        <path d="M80 110 V124 M70 117 H90" stroke="#D9A65A" strokeWidth="2" />
        {/* ladder */}
        <path d="M112 106 L122 136 M116 106 L126 136 M114 112 L124 112 M115 119 L125 119 M116 126 L126 126" stroke="#8A5A2B" strokeWidth="2.5" />
        {/* stilts */}
        <path d="M60 136 L58 156 M108 136 L110 156" stroke="#6E4520" strokeWidth="4" />
      </g>
      {/* second house, smaller, behind the bridge */}
      <g>
        <path d="M196 110 Q232 82 268 110 L268 115 L196 115 Z" fill="#A8763B" />
        <rect x="208" y="115" width="48" height="26" fill="#C99150" />
        <rect x="220" y="121" width="16" height="11" fill="#6E4520" />
        <path d="M214 141 L212 158 M250 141 L252 158" stroke="#6E4520" strokeWidth="3.5" />
      </g>
      {/* palm trees */}
      <g>
        <path d="M256 118 Q254 92 258 76" stroke="#2F7038" strokeWidth="4" fill="none" />
        <path d="M258 76 Q238 68 232 78 Q246 80 258 78 M258 76 Q278 66 286 76 Q272 80 258 78 M258 76 Q252 58 240 58 Q252 66 258 78 M258 76 Q266 56 278 58 Q266 66 258 78" fill="#3F8F4A" />
      </g>
      <g>
        <path d="M28 122 Q26 100 29 88" stroke="#2F7038" strokeWidth="3.5" fill="none" />
        <path d="M29 88 Q12 82 8 90 Q20 92 29 90 M29 88 Q46 80 52 88 Q40 92 29 90 M29 88 Q24 74 14 74 Q24 80 29 90 M29 88 Q36 72 46 74 Q36 80 29 90" fill="#3F8F4A" />
      </g>
    </svg>
  );
}

/** Rimba Explorer — rainforest canopy, hornbill, Malayan tiger, orangutan. */
export function RimbaArt({
  className = "",
  preserveAspectRatio,
}: {
  className?: string;
  preserveAspectRatio?: string;
}) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio={preserveAspectRatio} className={className} role="img" aria-label="Rimba Explorer artwork: a Malaysian tropical rainforest with a hornbill flying, a Malayan tiger and an orangutan in the canopy">
      <defs>
        <linearGradient id="rimba-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BDE8D2" />
          <stop offset="100%" stopColor="#E6F5EC" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="18" fill="url(#rimba-sky)" />
      {/* sun rays through the canopy */}
      <path d="M120 0 L96 120 L136 120 Z" fill="#FFF3C4" opacity="0.5" />
      <path d="M170 0 L156 100 L186 100 Z" fill="#FFF3C4" opacity="0.4" />
      {/* canopy silhouettes */}
      <path d="M0 0 H320 V34 Q284 20 250 36 Q210 16 168 34 Q128 14 88 32 Q44 16 0 36 Z" fill="#1E6B3C" />
      <path d="M0 0 H320 V18 Q270 8 220 20 Q160 6 100 18 Q50 6 0 20 Z" fill="#2F8A4E" />
      {/* big trunk left */}
      <path d="M24 36 Q30 90 22 200 L52 200 Q44 110 52 38 Z" fill="#7A4A22" />
      {/* hornbill flying */}
      <g transform="translate(214 46)">
        <path d="M0 0 Q18 -10 34 0 Q18 6 0 0 Z" fill="#191936" />
        <path d="M34 0 L46 -6 L40 2 Z" fill="#F4B942" />
        <path d="M8 -2 Q10 -14 20 -16 Q16 -8 18 -2 Z" fill="#F4B942" />
      </g>
      {/* orangutan in the left canopy */}
      <g transform="translate(38 44)">
        <path d="M18 26 Q6 20 2 34 Q8 46 20 46 Q30 46 34 36 Q30 28 18 26 Z" fill="#9C4A1E" />
        <circle cx="22" cy="22" r="10" fill="#B25A26" />
        <path d="M14 16 Q12 8 18 6 Q22 10 20 16 Z M30 16 Q34 8 30 6 Q24 10 26 16 Z" fill="#9C4A1E" />
        <circle cx="18" cy="21" r="1.6" fill="#191936" />
        <circle cx="26" cy="21" r="1.6" fill="#191936" />
        <path d="M19 26 Q22 28 25 26" stroke="#5C2A10" strokeWidth="1.6" fill="none" />
        <path d="M12 30 Q2 44 8 58" stroke="#9C4A1E" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>
      {/* forest floor bushes */}
      <path d="M0 168 Q40 150 84 166 Q120 152 160 168 Q206 148 250 166 Q290 150 320 166 V200 H0 Z" fill="#2F8A4E" />
      <path d="M0 184 Q60 170 120 184 Q200 168 260 184 Q292 176 320 184 V200 H0 Z" fill="#1E6B3C" />
      {/* Malayan tiger walking on the forest floor */}
      <g transform="translate(196 128)">
        <path d="M10 24 Q12 10 34 10 Q52 10 54 22 L58 34 Q60 44 50 46 L16 46 Q6 44 8 34 Z" fill="#E8942E" />
        <path d="M14 26 Q16 18 30 18 M34 12 L36 22 M44 12 L45 22 M52 18 Q54 24 52 28" stroke="#5C2A10" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* legs */}
        <path d="M16 44 L14 58 M26 44 L25 58 M40 44 L41 58 M50 44 L52 58" stroke="#E8942E" strokeWidth="7" strokeLinecap="round" />
        {/* tail */}
        <path d="M10 28 Q-2 26 -6 38" stroke="#E8942E" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* head */}
        <circle cx="58" cy="20" r="12" fill="#E8942E" />
        <path d="M50 12 Q52 4 58 8 M62 8 Q66 4 68 12" stroke="#E8942E" strokeWidth="4" fill="none" />
        <path d="M52 16 L54 20 M56 14 L57 18 M62 14 L63 18 M66 16 L65 20" stroke="#5C2A10" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="54" cy="21" r="1.8" fill="#191936" />
        <circle cx="64" cy="21" r="1.8" fill="#191936" />
        <path d="M56 26 Q59 29 62 26" stroke="#5C2A10" strokeWidth="1.8" fill="none" />
        <circle cx="59" cy="25" r="1.4" fill="#5C2A10" />
      </g>
      {/* ferns */}
      <g stroke="#1E6B3C" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M92 186 Q84 168 70 160 M92 186 Q96 166 108 158 M92 186 Q86 172 78 176" />
        <path d="M268 190 Q262 174 252 168 M268 190 Q274 172 284 166" />
      </g>
    </svg>
  );
}

/** Legenda Nusantara — wayang kulit performance: puppet, screen, gamelan. */
export function LegendaArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Legenda Nusantara artwork: a wayang kulit shadow-puppet performance with a glowing screen and gamelan instruments">
      <rect width="320" height="200" rx="18" fill="#1C1226" />
      {/* warm glow behind the screen */}
      <radialGradient id="legenda-glow" cx="0.5" cy="0.45" r="0.65">
        <stop offset="0%" stopColor="#F4B942" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#F4B942" stopOpacity="0" />
      </radialGradient>
      <rect width="320" height="200" rx="18" fill="url(#legenda-glow)" />
      {/* the kelir screen frame */}
      <rect x="86" y="24" width="150" height="120" rx="4" fill="#3A2A18" stroke="#6E4A24" strokeWidth="4" />
      <rect x="94" y="32" width="134" height="104" fill="#F4B942" opacity="0.9" />
      {/* banana-trunk base for the puppets */}
      <rect x="94" y="122" width="134" height="14" rx="4" fill="#4E7A2F" />
      {/* ornamental batik border top and bottom */}
      <path d="M0 14 H320 M0 186 H320" stroke="#8A5A2B" strokeWidth="4" />
      <g fill="#F4B942" opacity="0.8">
        <circle cx="18" cy="14" r="4" /><circle cx="50" cy="14" r="4" /><circle cx="82" cy="14" r="4" /><circle cx="114" cy="14" r="4" /><circle cx="146" cy="14" r="4" /><circle cx="178" cy="14" r="4" /><circle cx="210" cy="14" r="4" /><circle cx="242" cy="14" r="4" /><circle cx="274" cy="14" r="4" /><circle cx="306" cy="14" r="4" />
        <circle cx="18" cy="186" r="4" /><circle cx="50" cy="186" r="4" /><circle cx="82" cy="186" r="4" /><circle cx="114" cy="186" r="4" /><circle cx="146" cy="186" r="4" /><circle cx="178" cy="186" r="4" /><circle cx="210" cy="186" r="4" /><circle cx="242" cy="186" r="4" /><circle cx="274" cy="186" r="4" /><circle cx="306" cy="186" r="4" />
      </g>
      {/* the shadow puppet (wayang kulit character) */}
      <g transform="translate(142 30)">
        {/* head with the sumping ear ornaments */}
        <path d="M28 6 Q30 -2 38 0 Q46 -2 48 6 Q46 12 38 12 Q30 12 28 6 Z" fill="#2B1A10" />
        <path d="M26 4 Q20 0 18 6 Q20 10 26 8 Z M50 4 Q56 0 58 6 Q56 10 50 8 Z" fill="#8A1F1F" />
        <path d="M30 5 Q34 3 36 5 M42 5 Q44 3 46 5" stroke="#F4B942" strokeWidth="1" fill="none" />
        <path d="M34 2 L36 8 M40 2 L42 8" stroke="#F4B942" strokeWidth="0.8" />
        {/* pointed nose profile, the classic wayang silhouette */}
        <path d="M46 6 L52 8 L46 10 Z" fill="#2B1A10" />
        {/* neck + detailed body with batik-like cutouts */}
        <path d="M36 12 L40 12 L42 22 H34 Z" fill="#2B1A10" />
        <path d="M26 22 Q38 16 50 22 L54 52 Q38 60 22 52 Z" fill="#8A1F1F" />
        <path d="M30 28 Q38 24 46 28 M28 38 Q38 33 48 38 M27 48 Q38 43 49 48" stroke="#F4B942" strokeWidth="1.4" fill="none" />
        <circle cx="38" cy="33" r="2.2" fill="#F4B942" />
        <circle cx="38" cy="43" r="2.2" fill="#F4B942" />
        {/* articulated arms */}
        <path d="M26 24 Q14 34 10 46 L16 50 Q22 38 30 30 Z" fill="#2B1A10" />
        <path d="M50 24 Q62 30 68 22 L64 16 Q56 24 46 28 Z" fill="#2B1A10" />
        <circle cx="10" cy="48" r="3.4" fill="#F4B942" />
        <circle cx="68" cy="20" r="3.4" fill="#F4B942" />
        {/* the songkot control rod hint */}
        <path d="M38 58 L38 66" stroke="#2B1A10" strokeWidth="2" />
      </g>
      {/* gamelan gongs behind the screen on both sides */}
      <g>
        <path d="M20 152 Q44 138 68 152 L68 176 Q44 184 20 176 Z" fill="#6E4A24" />
        <ellipse cx="44" cy="156" rx="18" ry="8" fill="#F4B942" />
        <ellipse cx="44" cy="156" rx="18" ry="8" fill="none" stroke="#B8862B" strokeWidth="2" />
        <ellipse cx="44" cy="156" rx="9" ry="4" fill="#C9922E" />
        <path d="M30 176 V190 M58 176 V190" stroke="#4A331A" strokeWidth="4" />
      </g>
      <g>
        <path d="M252 152 Q276 138 300 152 L300 176 Q276 184 252 176 Z" fill="#6E4A24" />
        <ellipse cx="276" cy="156" rx="18" ry="8" fill="#F4B942" />
        <ellipse cx="276" cy="156" rx="18" ry="8" fill="none" stroke="#B8862B" strokeWidth="2" />
        <ellipse cx="276" cy="156" rx="9" ry="4" fill="#C9922E" />
        <path d="M262 176 V190 M290 176 V190" stroke="#4A331A" strokeWidth="4" />
      </g>
    </svg>
  );
}

/** Penang Heritage Trail — George Town shophouses, trishaw, street food. */
export function PenangArt({
  className = "",
  preserveAspectRatio,
}: {
  className?: string;
  preserveAspectRatio?: string;
}) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio={preserveAspectRatio} className={className} role="img" aria-label="Penang Heritage Trail artwork: George Town heritage shophouses, a trishaw and street food stalls">
      <defs>
        <linearGradient id="penang-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDEEF2" />
          <stop offset="100%" stopColor="#FADCE5" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="18" fill="url(#penang-sky)" />
      {/* tropical sun with a sprinkle of clouds */}
      <circle cx="272" cy="34" r="16" fill="#F0876E" />
      <ellipse cx="60" cy="34" rx="24" ry="8" fill="#FFFFFF" opacity="0.85" />
      <ellipse cx="84" cy="28" rx="16" ry="7" fill="#FFFFFF" opacity="0.7" />
      {/* row of shophouses */}
      <g>
        {/* left shophouse — 'five foot way' veranda style, mint green */}
        <rect x="12" y="52" width="86" height="110" fill="#7FB8A4" />
        <path d="M12 52 H98 L92 38 H18 Z" fill="#5E9985" />
        {/* upper windows with louvred shutters */}
        <rect x="22" y="60" width="18" height="26" fill="#FFF6E8" stroke="#2B5E4C" strokeWidth="2" />
        <path d="M22 68 H40 M22 76 H40" stroke="#2B5E4C" strokeWidth="1.2" />
        <rect x="50" y="60" width="18" height="26" fill="#FFF6E8" stroke="#2B5E4C" strokeWidth="2" />
        <path d="M50 68 H68 M50 76 H68" stroke="#2B5E4C" strokeWidth="1.2" />
        <rect x="78" y="60" width="18" height="26" fill="#FFF6E8" stroke="#2B5E4C" strokeWidth="2" />
        <path d="M78 68 H96 M78 76 H96" stroke="#2B5E4C" strokeWidth="1.2" />
        {/* arched veranda opening */}
        <path d="M24 140 Q24 96 55 96 Q86 96 86 140 Z" fill="#2B5E4C" />
        <path d="M28 140 Q28 100 55 100 Q82 100 82 140 Z" fill="#FDF1DC" />
        <rect x="30" y="130" width="14" height="10" fill="#7A4A22" />
        <path d="M22 140 H98" stroke="#4A7A68" strokeWidth="6" />
        {/* shophouse number plaque */}
        <rect x="44" y="44" width="14" height="9" rx="2" fill="#FFF6E8" />
      </g>
      <g>
        {/* middle shophouse — terracotta with decorative pilasters */}
        <rect x="104" y="60" width="82" height="102" fill="#E0836B" />
        <path d="M104 60 H186 L180 46 H110 Z" fill="#C4684F" />
        <rect x="114" y="70" width="16" height="24" fill="#FFF6E8" stroke="#7A3A26" strokeWidth="2" />
        <rect x="138" y="70" width="16" height="24" fill="#FFF6E8" stroke="#7A3A26" strokeWidth="2" />
        <rect x="162" y="70" width="16" height="24" fill="#FFF6E8" stroke="#7A3A26" strokeWidth="2" />
        <path d="M104 96 H186" stroke="#7A3A26" strokeWidth="2.5" />
        {/* shopfront */}
        <rect x="116" y="106" width="58" height="56" fill="#7A3A26" />
        <rect x="122" y="112" width="46" height="44" fill="#FDF1DC" />
        {/* shop awning with stripes */}
        <path d="M108 104 H182 L176 96 H114 Z" fill="#FFF6E8" />
        <path d="M112 104 H178 M116 100 H174" stroke="#E0836B" strokeWidth="2" />
        <rect x="130" y="118" width="30" height="8" rx="2" fill="#E0836B" opacity="0.7" />
      </g>
      <g>
        {/* right shophouse — indigo blue, corner building */}
        <rect x="192" y="50" width="116" height="112" fill="#4E7A9B" />
        <path d="M192 50 H308 L302 36 H198 Z" fill="#3A6280" />
        <rect x="202" y="60" width="20" height="26" fill="#FFF6E8" stroke="#1F3D54" strokeWidth="2" />
        <path d="M202 68 H222 M202 76 H222" stroke="#1F3D54" strokeWidth="1.2" />
        <rect x="230" y="60" width="20" height="26" fill="#FFF6E8" stroke="#1F3D54" strokeWidth="2" />
        <path d="M230 68 H250 M230 76 H250" stroke="#1F3D54" strokeWidth="1.2" />
        <rect x="258" y="60" width="20" height="26" fill="#FFF6E8" stroke="#1F3D54" strokeWidth="2" />
        <path d="M258 68 H278 M258 76 H278" stroke="#1F3D54" strokeWidth="1.2" />
        {/* ground floor with wide door */}
        <rect x="204" y="112" width="92" height="50" fill="#1F3D54" />
        <rect x="212" y="118" width="76" height="44" fill="#FDF1DC" />
        <rect x="240" y="118" width="22" height="44" fill="#C4684F" opacity="0.6" />
      </g>
      {/* street */}
      <path d="M0 162 H320 V200 H0 Z" fill="#D9C3A8" />
      <path d="M0 176 H320" stroke="#BFA27F" strokeWidth="3" strokeDasharray="14 10" />
      <path d="M0 192 H320" stroke="#BFA27F" strokeWidth="2" />
      {/* trishaw parked at the left */}
      <g transform="translate(44 128)">
        <circle cx="24" cy="56" r="17" fill="#C4684F" />
        <circle cx="24" cy="56" r="10" fill="#FDF1DC" stroke="#8A3A26" strokeWidth="1.6" />
        <circle cx="24" cy="56" r="2.6" fill="#8A3A26" />
        <path d="M8 44 Q24 30 44 42 L44 46 Q24 36 10 48 Z" fill="#C4684F" />
        {/* fringed canopy */}
        <path d="M6 46 Q24 36 46 46 L44 54 Q24 44 8 54 Z" fill="#E05858" />
        <path d="M8 54 L10 60 M18 49 L19 56 M30 47 L31 55 M42 51 L43 58" stroke="#E05858" strokeWidth="2" />
        <path d="M24 56 L54 40" stroke="#191936" strokeWidth="1.6" />
        <circle cx="56" cy="39" r="4.6" fill="#191936" />
        <path d="M52 36 L54 26 L58 28 L56 37 Z" fill="#F4B942" />
        {/* passenger seat */}
        <path d="M12 52 Q24 46 36 50 L34 60 Q24 56 14 58 Z" fill="#4E7A9B" />
      </g>
      {/* food stall (makan stall) on the right with hanging lamp and steam */}
      <g transform="translate(236 118)">
        <path d="M0 0 H56 L52 -8 H4 Z" fill="#8A5A2B" />
        <rect x="4" y="0" width="48" height="10" fill="#A8763B" />
        <path d="M6 10 L6 34 M50 10 L50 34" stroke="#6E4520" strokeWidth="3" />
        {/* wok + steam */}
        <ellipse cx="28" cy="10" rx="16" ry="5" fill="#FDF1DC" stroke="#6E4520" strokeWidth="2" />
        <path d="M18 -6 Q20 -14 16 -20 M28 -8 Q30 -16 26 -24 M38 -6 Q40 -14 36 -20" stroke="#FFFFFF" strokeWidth="3" fill="none" opacity="0.75" strokeLinecap="round" />
        {/* hanging lamp */}
        <path d="M28 0 L28 -26" stroke="#191936" strokeWidth="1.4" />
        <path d="M22 -30 L34 -30 L31 -22 L25 -22 Z" fill="#F4B942" />
        {/* little red stools */}
        <rect x="0" y="30" width="10" height="10" rx="2" fill="#E05858" />
        <rect x="46" y="30" width="10" height="10" rx="2" fill="#E05858" />
      </g>
    </svg>
  );
}

export const AVATAR_META: Record<string, { label: string; bg: string; accent: string }> = {
  fox: { label: "Fox", bg: "#FFE3BD", accent: "#F4711C" },
  tiger: { label: "Harimau", bg: "#FFF0B8", accent: "#E07A12" },
  cat: { label: "Astro Cat", bg: "#E9E0FF", accent: "#6D4AFF" },
  owl: { label: "Tech Owl", bg: "#D4F5EC", accent: "#198563" },
  panda: { label: "Panda", bg: "#DCEBFF", accent: "#2855E8" },
  rabbit: { label: "Sky Bunny", bg: "#FFE2EC", accent: "#D9487B" },
};

export function StudentAvatar({
  avatar,
  size = 40,
  ring = true,
}: {
  avatar: string;
  size?: number;
  ring?: boolean;
}) {
  const key = AVATAR_META[avatar] ? avatar : "fox";
  const meta = AVATAR_META[key];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={`Student avatar: ${meta.label}`}
      className={`shrink-0 rounded-full ${ring ? "ring-2 ring-white/70" : ""}`}
    >
      <circle cx="32" cy="32" r="32" fill={meta.bg} />

      {key === "fox" && (
        <g>
          {/* Pointed ears */}
          <path d="M12 26 L16 8 L28 18 Z" fill="#F4711C" />
          <path d="M15 23 L17.5 12 L24 19 Z" fill="#FFF4E3" />
          <path d="M52 26 L48 8 L36 18 Z" fill="#F4711C" />
          <path d="M49 23 L46.5 12 L40 19 Z" fill="#FFF4E3" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="20" ry="18" fill="#F4711C" />
          {/* Cream cheeks */}
          <path d="M12 36 Q20 34 32 46 Q44 34 52 36 Q51 54 32 54 Q13 54 12 36 Z" fill="#FFF8EE" />
          {/* Eyes + shine */}
          <circle cx="24" cy="34" r="3.4" fill="#1B2440" />
          <circle cx="40" cy="34" r="3.4" fill="#1B2440" />
          <circle cx="25.1" cy="32.8" r="1.2" fill="#FFFFFF" />
          <circle cx="41.1" cy="32.8" r="1.2" fill="#FFFFFF" />
          {/* Blush */}
          <ellipse cx="18.5" cy="39" rx="3" ry="1.8" fill="#FF9E80" opacity="0.65" />
          <ellipse cx="45.5" cy="39" rx="3" ry="1.8" fill="#FF9E80" opacity="0.65" />
          {/* Nose & smile */}
          <path d="M29 40 Q32 38 35 40 L32 44 Z" fill="#1B2440" />
          <path d="M27.5 46 Q32 49.5 36.5 46" stroke="#1B2440" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {key === "tiger" && (
        <g>
          {/* Round ears */}
          <circle cx="16" cy="18" r="7.5" fill="#F59E0B" />
          <circle cx="16" cy="18" r="4" fill="#FFF3D1" />
          <circle cx="48" cy="18" r="7.5" fill="#F59E0B" />
          <circle cx="48" cy="18" r="4" fill="#FFF3D1" />
          {/* Head */}
          <circle cx="32" cy="36" r="20" fill="#F59E0B" />
          {/* Tiger stripes */}
          <path d="M28 17 L30 23 M32 16 L32 23 M36 17 L34 23" stroke="#1B2440" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 33 L18 34 M13 38 L18 38 M51 33 L46 34 M51 38 L46 38" stroke="#1B2440" strokeWidth="2.2" strokeLinecap="round" />
          {/* Cream muzzle */}
          <ellipse cx="32" cy="44" rx="11" ry="8" fill="#FFF9EB" />
          {/* Eyes */}
          <circle cx="24" cy="33" r="3.4" fill="#1B2440" />
          <circle cx="40" cy="33" r="3.4" fill="#1B2440" />
          <circle cx="25.1" cy="31.8" r="1.2" fill="#FFFFFF" />
          <circle cx="41.1" cy="31.8" r="1.2" fill="#FFFFFF" />
          {/* Nose & happy grin */}
          <path d="M29 40.5 Q32 39 35 40.5 L32 44 Z" fill="#C95510" />
          <path d="M27 46 Q32 50 37 46" stroke="#1B2440" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {key === "cat" && (
        <g>
          {/* Tall cat ears */}
          <path d="M13 27 L16 9 L28 19 Z" fill="#6D4AFF" />
          <path d="M16 23 L18 13 L24.5 19.5 Z" fill="#F9A8D4" />
          <path d="M51 27 L48 9 L36 19 Z" fill="#6D4AFF" />
          <path d="M48 23 L46 13 L39.5 19.5 Z" fill="#F9A8D4" />
          {/* Head */}
          <ellipse cx="32" cy="37" rx="19.5" ry="17.5" fill="#7C5CFF" />
          {/* Forehead star */}
          <circle cx="32" cy="24" r="2.2" fill="#FFC93C" />
          {/* Eyes */}
          <circle cx="24" cy="35" r="3.6" fill="#1B2440" />
          <circle cx="40" cy="35" r="3.6" fill="#1B2440" />
          <circle cx="25.2" cy="33.7" r="1.3" fill="#FFFFFF" />
          <circle cx="41.2" cy="33.7" r="1.3" fill="#FFFFFF" />
          {/* Blush */}
          <ellipse cx="18.5" cy="40" rx="3" ry="1.8" fill="#F9A8D4" opacity="0.75" />
          <ellipse cx="45.5" cy="40" rx="3" ry="1.8" fill="#F9A8D4" opacity="0.75" />
          {/* Whiskers */}
          <path d="M10 38 L17 39 M11 43 L17 42 M54 38 L47 39 M53 43 L47 42" stroke="#EDE9FE" strokeWidth="1.6" strokeLinecap="round" />
          {/* Cute cat mouth */}
          <polygon points="30,40 34,40 32,42.5" fill="#F9A8D4" />
          <path d="M27.5 44.5 Q30 47 32 44.5 Q34 47 36.5 44.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>
      )}

      {key === "owl" && (
        <g>
          {/* Ear tufts */}
          <path d="M14 22 L15 11 L24 18 Z" fill="#198563" />
          <path d="M50 22 L49 11 L40 18 Z" fill="#198563" />
          {/* Body/Head */}
          <circle cx="32" cy="36" r="20" fill="#22A98F" />
          {/* Belly scallops */}
          <path d="M21 48 Q32 42 43 48 Q40 56 32 56 Q24 56 21 48 Z" fill="#D4F5EC" />
          {/* Big owl glasses / eye rings */}
          <circle cx="23.5" cy="33" r="8" fill="#FFFFFF" stroke="#1B2440" strokeWidth="2.4" />
          <circle cx="40.5" cy="33" r="8" fill="#FFFFFF" stroke="#1B2440" strokeWidth="2.4" />
          <line x1="31.5" y1="33" x2="32.5" y2="33" stroke="#1B2440" strokeWidth="2.4" />
          {/* Pupils */}
          <circle cx="24" cy="33" r="3.6" fill="#1B2440" />
          <circle cx="40" cy="33" r="3.6" fill="#1B2440" />
          <circle cx="25.2" cy="31.8" r="1.3" fill="#FFFFFF" />
          <circle cx="41.2" cy="31.8" r="1.3" fill="#FFFFFF" />
          {/* Golden beak */}
          <path d="M28.5 39 L35.5 39 L32 45 Z" fill="#FFC93C" stroke="#C95510" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      )}

      {key === "panda" && (
        <g>
          {/* Round dark ears */}
          <circle cx="16" cy="18" r="7.5" fill="#1B2440" />
          <circle cx="48" cy="18" r="7.5" fill="#1B2440" />
          {/* White face */}
          <circle cx="32" cy="36" r="20" fill="#FFFFFF" stroke="#1B2440" strokeWidth="1.5" />
          {/* Tilted panda eye patches */}
          <ellipse cx="23" cy="34" rx="6.2" ry="7.2" transform="rotate(-16 23 34)" fill="#1B2440" />
          <ellipse cx="41" cy="34" rx="6.2" ry="7.2" transform="rotate(16 41 34)" fill="#1B2440" />
          {/* Sparkling eyes */}
          <circle cx="23.5" cy="33.5" r="2.6" fill="#FFFFFF" />
          <circle cx="40.5" cy="33.5" r="2.6" fill="#FFFFFF" />
          <circle cx="24" cy="33.8" r="1.3" fill="#1B2440" />
          <circle cx="40" cy="33.8" r="1.3" fill="#1B2440" />
          {/* Rosy cheeks */}
          <ellipse cx="17.5" cy="41.5" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.8" />
          <ellipse cx="46.5" cy="41.5" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.8" />
          {/* Nose & smile */}
          <ellipse cx="32" cy="41" rx="3.2" ry="2.2" fill="#1B2440" />
          <path d="M27.5 45.5 Q32 49 36.5 45.5" stroke="#1B2440" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {key === "rabbit" && (
        <g>
          {/* Tall bunny ears */}
          <ellipse cx="22" cy="16" rx="5.5" ry="13" transform="rotate(-8 22 16)" fill="#FFFFFF" stroke="#F472B6" strokeWidth="1.4" />
          <ellipse cx="22" cy="17" rx="2.6" ry="8.5" transform="rotate(-8 22 17)" fill="#FBCFE8" />
          <ellipse cx="42" cy="16" rx="5.5" ry="13" transform="rotate(8 42 16)" fill="#FFFFFF" stroke="#F472B6" strokeWidth="1.4" />
          <ellipse cx="42" cy="17" rx="2.6" ry="8.5" transform="rotate(8 42 17)" fill="#FBCFE8" />
          {/* Round white head */}
          <circle cx="32" cy="39" r="18" fill="#FFFFFF" stroke="#F472B6" strokeWidth="1.4" />
          {/* Eyes */}
          <circle cx="24.5" cy="37" r="3.2" fill="#1B2440" />
          <circle cx="39.5" cy="37" r="3.2" fill="#1B2440" />
          <circle cx="25.5" cy="35.8" r="1.2" fill="#FFFFFF" />
          <circle cx="40.5" cy="35.8" r="1.2" fill="#FFFFFF" />
          {/* Rosy cheeks */}
          <ellipse cx="19" cy="42" rx="3.2" ry="1.9" fill="#F9A8D4" opacity="0.75" />
          <ellipse cx="45" cy="42" rx="3.2" ry="1.9" fill="#F9A8D4" opacity="0.75" />
          {/* Pink nose & smile */}
          <ellipse cx="32" cy="42.5" rx="2.4" ry="1.7" fill="#F472B6" />
          <path d="M28 46 Q30 48.5 32 46 Q34 48.5 36 46" stroke="#1B2440" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

export const AVATAR_KEYS = Object.keys(AVATAR_META);

const achievementIcons: Record<string, ReactNode> = {
  bug: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <ellipse cx="24" cy="27" rx="12" ry="14" fill="#2855E8" />
      <circle cx="24" cy="18" r="8" fill="#A78BFA" />
      <circle cx="21" cy="17" r="2" fill="#191936" />
      <circle cx="27" cy="17" r="2" fill="#191936" />
      <path d="M12 20 L5 15 M36 20 L43 15 M11 29 L3 28 M37 29 L45 28 M14 36 L8 42 M34 36 L40 42" stroke="#2855E8" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
  coin: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <circle cx="24" cy="24" r="17" fill="#FFB86B" />
      <circle cx="24" cy="24" r="11" fill="#FFF3E2" />
      <path d="M24 17 L26 21 L30 22 L27 25 L28 29 L24 27 L20 29 L21 25 L18 22 L22 21 Z" fill="#FFB86B" />
    </svg>
  ),
  compass: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <circle cx="24" cy="24" r="17" fill="#F1ECFF" />
      <circle cx="24" cy="24" r="17" fill="none" stroke="#A78BFA" strokeWidth="3" />
      <path d="M24 10 L28 22 L24 38 L20 22 Z" fill="#2855E8" />
      <circle cx="24" cy="24" r="3" fill="#191936" />
    </svg>
  ),
  flag: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <path d="M14 6 V42" stroke="#191936" strokeWidth="3" strokeLinecap="round" />
      <path d="M14 8 L34 13 L14 20 Z" fill="#FFB86B" />
      <path d="M14 8 L34 13 L14 20 Z" fill="none" stroke="#E45858" strokeWidth="0" />
      <circle cx="34" cy="13" r="3.5" fill="#22A06B" />
    </svg>
  ),
  lightbulb: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <path d="M24 6 A12 12 0 0 1 36 18 C36 25 30 27 30 33 L18 33 C18 27 12 25 12 18 A12 12 0 0 1 24 6 Z" fill="#FFB86B" />
      <rect x="18" y="35" width="12" height="4" rx="2" fill="#191936" />
      <rect x="20" y="41" width="8" height="3" rx="1.5" fill="#191936" />
      <path d="M24 12 V22 M20 17 H28" stroke="#FFF3E2" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <path d="M24 4 L29 18 L44 19 L32 28 L36 43 L24 35 L12 43 L16 28 L4 19 L19 18 Z" fill="#A78BFA" />
      <path d="M24 12 L27 20 L35 21 L29 26 L31 34 L24 30 L17 34 L19 26 L13 21 L21 20 Z" fill="#F1ECFF" />
    </svg>
  ),
  trophy: (
    <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
      <path d="M14 8 H34 V20 A10 10 0 0 1 14 20 Z" fill="#FFB86B" />
      <path d="M14 11 H8 V15 A6 6 0 0 0 14 20 M34 11 H40 V15 A6 6 0 0 1 34 20" fill="none" stroke="#FFB86B" strokeWidth="3" />
      <rect x="21" y="28" width="6" height="8" fill="#E45858" />
      <rect x="14" y="36" width="20" height="6" rx="3" fill="#2855E8" />
    </svg>
  ),
};

export function AchievementIcon({ icon }: { icon: string }) {
  return <>{achievementIcons[icon] ?? achievementIcons.star}</>;
}

// A simple inline "mascot" for the ILMU Mentor panel
export function MentorMascot({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="ILMU Mentor">
      <circle cx="24" cy="24" r="22" fill="#F1ECFF" />
      <path d="M8 26 A16 16 0 0 1 40 26 L40 40 L8 40 Z" fill="#A78BFA" />
      <circle cx="18" cy="24" r="3" fill="#191936" />
      <circle cx="30" cy="24" r="3" fill="#191936" />
      <path d="M20 30 Q24 33 28 30" stroke="#191936" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M24 2 L27 9 L24 12 L21 9 Z" fill="#FFB86B" />
      <rect x="12" y="14" width="9" height="4" rx="2" fill="#FFB86B" opacity="0.9" transform="rotate(-12 16 16)" />
      <rect x="27" y="14" width="9" height="4" rx="2" fill="#FFB86B" opacity="0.9" transform="rotate(12 32 16)" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Adventure-arcade dashboard art — smooth 2D illustrated frames and tokens.
// ---------------------------------------------------------------------------

/** Smooth illustrated portrait frame: layered rings + leaf crest, drawn in
 *  the same flat style as the game scenes. The avatar sits inside. */
export function PlayerFrame({ size = 104 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="presentation"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* outer glow ring */}
      <circle cx="50" cy="54" r="44" fill="#FFC93C" opacity="0.35" />
      <circle cx="50" cy="54" r="44" fill="none" stroke="#FFC93C" strokeWidth="3" />
      {/* main ring */}
      <circle cx="50" cy="54" r="38" fill="#F9F1E3" stroke="#1B2440" strokeWidth="4" />
      {/* inner window */}
      <circle cx="50" cy="54" r="30" fill="#FFF" stroke="#2D6BFF" strokeWidth="2.5" opacity="0.9" />
      {/* leaf crest on top — Malaysian flora flourish */}
      <g transform="translate(50 8)">
        <path d="M0 10 C-8 8 -12 2 -10 -4 C-4 -2 0 2 0 8 Z" fill="#2BBFA3" />
        <path d="M0 10 C8 8 12 2 10 -4 C4 -2 0 2 0 8 Z" fill="#2BBFA3" />
        <path d="M0 12 L0 2" stroke="#1B2440" strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* sparkle accents */}
      <circle cx="14" cy="30" r="2.4" fill="#FFC93C" />
      <circle cx="86" cy="34" r="1.8" fill="#2D6BFF" opacity="0.6" />
    </svg>
  );
}

/** A smooth golden adventure coin with a star cut-out — the XP token. */
export function XpCoin({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label="XP coins"
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="11" fill="#FFC93C" />
      <circle cx="12" cy="12" r="11" fill="none" stroke="#C95510" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="8" fill="#FFE28A" />
      <path
        d="M12 7.5 L13.4 10.3 L16.5 10.7 L14.2 12.8 L14.9 15.9 L12 14.3 L9.1 15.9 L9.8 12.8 L7.5 10.7 L10.6 10.3 Z"
        fill="#F4711C"
      />
    </svg>
  );
}

/** A glossy adventure trophy cup — earned trophies sit on a sunburst. */
export function TrophyCup({ owned, size = 44 }: { owned: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-hidden="true"
      className={owned ? "animate-celebrate" : ""}
    >
      {owned && (
        <g>
          <path d="M24 2 L26 8 L32 6 L28 11 L34 13 L27 15 L24 21 L21 15 L14 13 L20 11 L16 6 L22 8 Z" fill="#FFC93C" opacity="0.45" />
          <circle cx="24" cy="24" r="20" fill="#FFC93C" opacity="0.25" />
        </g>
      )}
      {/* handles */}
      <path d="M14 14 Q6 14 8 22 Q9 27 15 26" fill="none" stroke={owned ? "#C95510" : "#9AA3B8"} strokeWidth="3" />
      <path d="M34 14 Q42 14 40 22 Q39 27 33 26" fill="none" stroke={owned ? "#C95510" : "#9AA3B8"} strokeWidth="3" />
      {/* cup */}
      <path d="M14 12 H34 V20 A10 10 0 0 1 14 20 Z" fill={owned ? "#FFC93C" : "#B9C0CE"} />
      <path d="M14 12 H34 V14 H14 Z" fill={owned ? "#FFE28A" : "#CBD1DD"} />
      {/* star emblem */}
      <path d="M24 15 L25.2 17.6 L28 17.8 L25.9 19.7 L26.5 22.4 L24 21 L21.5 22.4 L22.1 19.7 L20 17.8 L22.8 17.6 Z" fill={owned ? "#F4711C" : "#8E97A8"} />
      {/* stem + base */}
      <path d="M21 26 L21 31 H27 L27 26 Z" fill={owned ? "#E0A82E" : "#A7AFC0"} />
      <rect x="16" y="31" width="16" height="5" rx="2" fill={owned ? "#C95510" : "#8E97A8"} />
      {/* shine tick */}
      <path d="M17 14 Q17 18 18 21" stroke="#FFF" strokeWidth="1.6" opacity={owned ? 0.8 : 0.3} fill="none" strokeLinecap="round" />
    </svg>
  );
}
