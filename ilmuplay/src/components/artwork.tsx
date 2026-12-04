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
      viewBox="0 0 48 48"
      role="img"
      aria-label="ILMUplay logo"
    >
      <rect x="2" y="2" width="44" height="44" rx="14" fill="#2855E8" />
      <path d="M10 13 L24 8 L38 13 L38 26 C38 33 32 38 24 41 C16 38 10 33 10 26 Z" fill="#F1ECFF" />
      <path d="M10 13 L24 18 L38 13 M24 18 L24 41" stroke="#A78BFA" strokeWidth="2" fill="none" />
      <circle cx="19" cy="25" r="2.2" fill="#FFB86B" />
      <circle cx="29" cy="25" r="2.2" fill="#FFB86B" />
      <path d="M20 31 Q24 34 28 31" stroke="#191936" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function WauArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Wau Adventure artwork: a traditional Malaysian kite flying over hills">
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

export function GameArt({
  thumbnail,
  className = "",
}: {
  thumbnail: string;
  className?: string;
}) {
  if (thumbnail === "wau") return <WauArt className={className} />;
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true">
      <rect width="320" height="200" rx="18" fill="#F1ECFF" />
    </svg>
  );
}

const avatarColors: Record<string, { bg: string; face: string }> = {
  fox: { bg: "#FFB86B", face: "#191936" },
  cat: { bg: "#A78BFA", face: "#191936" },
  owl: { bg: "#22A06B", face: "#FFFFFF" },
  panda: { bg: "#2B2B55", face: "#FFFFFF" },
  rabbit: { bg: "#F1ECFF", face: "#191936" },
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
  const colors = avatarColors[avatar] ?? avatarColors.fox;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label={`Student avatar: ${avatar}`}
      className={ring ? "ring-2 ring-white/60 rounded-full" : ""}
    >
      <circle cx="24" cy="24" r="24" fill={colors.bg} />
      {/* Ears */}
      <path d="M10 16 L14 6 L20 13 Z" fill={colors.bg} />
      <path d="M38 16 L34 6 L28 13 Z" fill={colors.bg} />
      {/* Eyes */}
      <circle cx="18" cy="24" r="3" fill={colors.face} />
      <circle cx="30" cy="24" r="3" fill={colors.face} />
      {/* Snout */}
      <path d="M24 28 L28 31 L24 34 L20 31 Z" fill="#FFFFFF" opacity="0.9" />
      <circle cx="24" cy="31" r="1.4" fill="#191936" />
      <path d="M19 37 Q24 40 29 37" stroke={colors.face} strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export const AVATAR_KEYS = Object.keys(avatarColors);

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
