"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

// ---------------------------------------------------------------------------
// High-craft illustrated Hero World for ILMUplay.
// Replaces low-poly primitive 3D geometry with crisp, multi-layered vector
// game art: twilight aurora sky, twinkling stars, floating sky-islands with
// waterfalls & kampung roofs, a detailed traditional Wau Bulan kite, and
// floating code gems + coins with subtle cursor parallax.
// ---------------------------------------------------------------------------

const STARS = [
  { x: 6, y: 12, r: 1.8, delay: 0.1 },
  { x: 14, y: 28, r: 1.2, delay: 0.9 },
  { x: 22, y: 9, r: 2.2, delay: 0.4 },
  { x: 31, y: 20, r: 1.4, delay: 1.3 },
  { x: 40, y: 8, r: 1.6, delay: 0.7 },
  { x: 52, y: 14, r: 2.0, delay: 1.6 },
  { x: 63, y: 10, r: 1.3, delay: 0.2 },
  { x: 74, y: 22, r: 2.1, delay: 1.1 },
  { x: 83, y: 11, r: 1.5, delay: 0.5 },
  { x: 92, y: 26, r: 1.9, delay: 1.4 },
  { x: 11, y: 48, r: 1.3, delay: 1.8 },
  { x: 88, y: 45, r: 1.6, delay: 0.8 },
  { x: 47, y: 34, r: 1.2, delay: 2.0 },
  { x: 68, y: 38, r: 1.4, delay: 0.3 },
  { x: 26, y: 42, r: 1.5, delay: 1.2 },
  { x: 95, y: 14, r: 1.4, delay: 0.6 },
];

const CODE_GEMS = [
  { label: "{ }", x: "10%", y: "25%", color: "from-[#FF2E93] to-[#7C3AED] shadow-[#FF2E93]/40", delay: 0 },
  { label: "score += 1", x: "77%", y: "21%", color: "from-[#00F5D4] to-[#0096C7] shadow-[#00F5D4]/40", delay: 0.6 },
  { label: "if (fly)", x: "14%", y: "64%", color: "from-[#00BBF9] to-[#4361EE] shadow-[#00BBF9]/40", delay: 1.1 },
  { label: "loop()", x: "79%", y: "62%", color: "from-[#FFE600] to-[#FF5E00] shadow-[#FF7A00]/40", delay: 0.4 },
];

export default function HeroWorldArt({
  reducedMotion,
  isMobile,
}: {
  reducedMotion: boolean;
  isMobile?: boolean;
}) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion || isMobile) return;
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion, isMobile]);

  const px = (factor: number) =>
    reducedMotion || isMobile
      ? undefined
      : {
          transform: `translate3d(${parallax.x * factor}px, ${parallax.y * factor}px, 0)`,
          transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        };

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      {/* Vibrant electric sunset & aurora sky */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_15%,rgba(0,245,212,0.32),transparent_55%),radial-gradient(ellipse_at_85%_75%,rgba(255,46,147,0.42),transparent_55%),radial-gradient(ellipse_at_15%_80%,rgba(255,158,0,0.34),transparent_55%),linear-gradient(180deg,#160B52_0%,#2E148E_42%,#5F1DC4_76%,#B5179E_100%)]" />

      {/* Vivid neon aurora ribbons */}
      <div className="absolute -left-24 top-[8%] h-80 w-[65%] rotate-[-8deg] rounded-full bg-gradient-to-r from-[#00F5D4]/35 via-[#00BBF9]/30 to-transparent blur-3xl" />
      <div className="absolute -right-24 top-[18%] h-72 w-[60%] rotate-[10deg] rounded-full bg-gradient-to-l from-[#FF2E93]/40 via-[#FF9E00]/30 to-transparent blur-3xl" />

      {/* Twinkling starfield */}
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        {STARS.map((s, idx) => (
          <motion.circle
            key={idx}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.r}
            fill="#FFF7E2"
            animate={
              reducedMotion
                ? { opacity: 0.7 }
                : { opacity: [0.25, 1, 0.25], scale: [0.85, 1.25, 0.85] }
            }
            transition={{
              repeat: Infinity,
              duration: 2.6 + (idx % 4) * 0.6,
              delay: s.delay,
              ease: "easeInOut",
            }}
          />
        ))}
      </svg>

      {/* Radiant golden solar orb */}
      <div
        style={px(-8)}
        className="absolute right-[10%] top-[11%] hidden sm:block"
      >
        <div className="relative h-28 w-28 rounded-full bg-gradient-to-br from-[#FFF3B0] via-[#FFE600] to-[#FF4D00] shadow-[0_0_100px_rgba(255,214,10,0.7)]">
          <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-transparent via-white/30 to-white/60" />
        </div>
      </div>

      {/* Distant layered mountain silhouettes */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-[44%] w-full opacity-85"
      >
        <defs>
          <linearGradient id="hero-mtn-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7209B7" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#3A0CA3" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="hero-mtn-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3A0CA3" />
            <stop offset="100%" stopColor="#1D0B5C" />
          </linearGradient>
        </defs>
        <path
          d="M0 250 Q180 150 360 220 Q560 120 760 215 Q960 130 1160 205 Q1320 155 1440 210 V420 H0 Z"
          fill="url(#hero-mtn-back)"
        />
        <path
          d="M0 310 Q220 220 440 285 Q680 210 920 290 Q1180 225 1440 280 V420 H0 Z"
          fill="url(#hero-mtn-front)"
        />
      </svg>

      {/* Left Floating Sky Island (with waterfall, kampung hut & crystal) */}
      <motion.div
        style={px(14)}
        animate={reducedMotion ? undefined : { y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 5.2, ease: "easeInOut" }}
        className="absolute bottom-[10%] left-[-4%] w-[260px] opacity-90 sm:left-[3%] sm:w-[320px] lg:w-[360px]"
      >
        <FloatingIslandLeft />
      </motion.div>

      {/* Right Floating Sky Island (with palm tree, glowing crystal & coins) */}
      <motion.div
        style={px(18)}
        animate={reducedMotion ? undefined : { y: [0, -12, 0] }}
        transition={{ repeat: Infinity, duration: 4.6, delay: 0.7, ease: "easeInOut" }}
        className="absolute bottom-[12%] right-[-5%] w-[240px] opacity-90 sm:right-[3%] sm:w-[300px] lg:w-[340px]"
      >
        <FloatingIslandRight />
      </motion.div>

      {/* Hero Wau Bulan Kite — soaring on the upper-right / center-right */}
      <motion.div
        style={px(-22)}
        animate={
          reducedMotion
            ? undefined
            : { y: [0, -14, 0], rotate: [-4, 2, -4] }
        }
        transition={{ repeat: Infinity, duration: 4.2, ease: "easeInOut" }}
        className="absolute left-1/2 top-[13%] -translate-x-1/2 opacity-35 sm:left-auto sm:right-[11%] sm:top-[16%] sm:translate-x-0 sm:opacity-95"
      >
        <DetailedWauBulan className="w-48 drop-shadow-[0_24px_40px_rgba(18,22,54,0.65)] sm:w-64 lg:w-72" />
      </motion.div>

      {/* Floating Code Gems (desktop & tablet) */}
      {!isMobile &&
        CODE_GEMS.map((gem) => (
          <motion.div
            key={gem.label}
            style={{ left: gem.x, top: gem.y, ...px(10) }}
            animate={
              reducedMotion
                ? undefined
                : { y: [0, -10, 0], rotate: [-2, 2, -2] }
            }
            transition={{
              repeat: Infinity,
              duration: 3.8,
              delay: gem.delay,
              ease: "easeInOut",
            }}
            className="absolute hidden md:flex"
          >
            <div
              className={`rounded-2xl border border-white/25 bg-gradient-to-br ${gem.color} px-4 py-2 font-mono text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur`}
            >
              {gem.label}
            </div>
          </motion.div>
        ))}

      {/* Soft twinkling coins */}
      {!isMobile && (
        <>
          <HeroCoin className="left-[27%] top-[23%] hidden sm:block" delay={0.2} reducedMotion={reducedMotion} />
          <HeroCoin className="right-[28%] bottom-[28%] hidden sm:block" delay={1.0} reducedMotion={reducedMotion} />
          <HeroCoin className="left-[34%] bottom-[20%] hidden lg:block" delay={0.6} reducedMotion={reducedMotion} />
        </>
      )}
    </div>
  );
}

function HeroCoin({
  className,
  delay,
  reducedMotion,
}: {
  className: string;
  delay: number;
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      className={`absolute ${className}`}
      animate={reducedMotion ? undefined : { y: [0, -9, 0], rotate: [0, 8, 0] }}
      transition={{ repeat: Infinity, duration: 2.8, delay, ease: "easeInOut" }}
    >
      <svg width="38" height="38" viewBox="0 0 40 40" className="drop-shadow-[0_6px_14px_rgba(255,184,107,0.45)]">
        <defs>
          <linearGradient id={`coin-${delay}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFE58F" />
            <stop offset="55%" stopColor="#FFC93C" />
            <stop offset="100%" stopColor="#E67E22" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="17" fill={`url(#coin-${delay})`} stroke="#FFF4D2" strokeWidth="2.5" />
        <circle cx="20" cy="20" r="12" fill="none" stroke="#C95510" strokeOpacity="0.35" strokeWidth="1.5" />
        <path
          d="M20 11 L22.2 16.5 L28 17 L23.5 20.8 L24.9 26.5 L20 23.4 L15.1 26.5 L16.5 20.8 L12 17 L17.8 16.5 Z"
          fill="#FFF7DF"
        />
      </svg>
    </motion.div>
  );
}

/** Crisp, ornate traditional Malaysian Wau Bulan SVG illustration */
export function DetailedWauBulan({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 320" className={className} fill="none">
      <defs>
        <linearGradient id="wau-upper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="55%" stopColor="#6D4AFF" />
          <stop offset="100%" stopColor="#3B21B8" />
        </linearGradient>
        <linearGradient id="wau-wing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD166" />
          <stop offset="55%" stopColor="#F4711C" />
          <stop offset="100%" stopColor="#C95510" />
        </linearGradient>
        <linearGradient id="wau-crescent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2BBFA3" />
          <stop offset="100%" stopColor="#1B8A75" />
        </linearGradient>
        <linearGradient id="wau-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF3C4" />
          <stop offset="100%" stopColor="#FFC93C" />
        </linearGradient>
      </defs>

      {/* Soft aura behind kite */}
      <ellipse cx="130" cy="128" rx="96" ry="96" fill="#A78BFA" fillOpacity="0.16" />

      {/* Flowing tail ribbons */}
      <path
        d="M130 228 Q112 256 122 280 Q130 296 116 314"
        stroke="#FFC93C"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M130 228 Q148 258 138 282 Q130 298 144 316"
        stroke="#2BBFA3"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M56 118 Q40 152 48 182" stroke="#FFB86B" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M204 118 Q220 152 212 182" stroke="#FFB86B" strokeWidth="3.5" strokeLinecap="round" />
      {/* Tassels */}
      <circle cx="48" cy="184" r="5" fill="#FFC93C" />
      <circle cx="212" cy="184" r="5" fill="#FFC93C" />

      {/* Head crest (Jambul) */}
      <path
        d="M130 14 C138 28 146 36 130 48 C114 36 122 28 130 14 Z"
        fill="url(#wau-gold)"
        stroke="#FFF8E7"
        strokeWidth="2"
      />

      {/* Upper wing tips & main body */}
      <path
        d="M130 42 C164 56 206 72 224 108 C196 118 164 126 146 150 L130 170 L114 150 C96 126 64 118 36 108 C54 72 96 56 130 42 Z"
        fill="url(#wau-upper)"
        stroke="#F1ECFF"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Warm orange-gold inner wing panels */}
      <path
        d="M130 56 C154 68 182 82 196 104 C174 112 152 118 130 138 C108 118 86 112 64 104 C78 82 106 68 130 56 Z"
        fill="url(#wau-wing)"
        stroke="#FFF3C4"
        strokeWidth="2"
      />

      {/* Crescent moon lower tail (Wau Bulan signature) */}
      <path
        d="M130 154 C156 154 186 172 194 202 C170 192 150 202 130 232 C110 202 90 192 66 202 C74 172 104 154 130 154 Z"
        fill="url(#wau-crescent)"
        stroke="#E6FFFA"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Gold inner crescent trim */}
      <path
        d="M130 166 C148 166 168 178 175 194 C158 188 144 196 130 216 C116 196 102 188 85 194 C92 178 112 166 130 166 Z"
        fill="url(#wau-gold)"
        fillOpacity="0.88"
      />

      {/* Spine & bamboo ribs */}
      <path d="M130 42 V230" stroke="#FFF7E2" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M44 107 Q130 124 216 107" stroke="#FFF7E2" strokeWidth="3" strokeLinecap="round" />

      {/* Ornate floral / songket motifs */}
      <circle cx="92" cy="96" r="5" fill="#FFF7E2" fillOpacity="0.7" />
      <circle cx="168" cy="96" r="5" fill="#FFF7E2" fillOpacity="0.7" />
      <circle cx="130" cy="186" r="5.5" fill="#191936" />
      <circle cx="130" cy="186" r="2.5" fill="#FFC93C" />

      {/* Friendly character face */}
      <circle cx="116" cy="92" r="5.5" fill="#191936" />
      <circle cx="144" cy="92" r="5.5" fill="#191936" />
      <circle cx="114.5" cy="90" r="2" fill="#FFFFFF" />
      <circle cx="142.5" cy="90" r="2" fill="#FFFFFF" />
      <path
        d="M121 103 Q130 112 139 103"
        stroke="#191936"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Rosy cheeks */}
      <ellipse cx="106" cy="99" rx="4.5" ry="2.5" fill="#FF7B7B" fillOpacity="0.65" />
      <ellipse cx="154" cy="99" rx="4.5" ry="2.5" fill="#FF7B7B" fillOpacity="0.65" />
    </svg>
  );
}

function FloatingIslandLeft() {
  return (
    <svg viewBox="0 0 360 280" fill="none">
      <defs>
        <linearGradient id="isl-rock-l" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6E56B0" />
          <stop offset="100%" stopColor="#2E235C" />
        </linearGradient>
        <linearGradient id="isl-grass-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="isl-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Rock underside */}
      <path
        d="M42 140 L318 140 L272 212 L212 246 L160 220 L108 258 L66 196 Z"
        fill="url(#isl-rock-l)"
      />
      <path d="M108 258 L160 220 L144 140 L78 140 Z" fill="#4C3885" fillOpacity="0.5" />

      {/* Lush grass cap */}
      <path
        d="M28 134 Q180 110 332 134 Q338 154 316 158 Q250 148 180 160 Q100 150 40 158 Q22 152 28 134 Z"
        fill="url(#isl-grass-l)"
      />

      {/* Cascading waterfall */}
      <path d="M226 146 L248 146 L254 252 L222 252 Z" fill="url(#isl-water)" />
      <ellipse cx="237" cy="146" rx="14" ry="4" fill="#BAE6FD" />

      {/* Kampung wooden house with glowing window */}
      <g transform="translate(88, 72)">
        <rect x="12" y="34" width="52" height="30" rx="3" fill="#D99B66" />
        <path d="M2 36 Q38 6 74 36 Z" fill="#F4711C" stroke="#C95510" strokeWidth="2.5" />
        <rect x="24" y="42" width="12" height="12" rx="2" fill="#FFE58F" />
        <rect x="44" y="42" width="12" height="22" rx="2" fill="#7C4D2B" />
      </g>

      {/* Glowing lavender crystal */}
      <polygon points="274,88 290,114 282,134 264,134 258,112" fill="#C4B5FD" />
      <polygon points="274,88 290,114 274,134" fill="#8B5CF6" />

      {/* Rounded trees */}
      <rect x="184" y="102" width="8" height="30" rx="3" fill="#7C4D2B" />
      <circle cx="188" cy="92" r="22" fill="#22C55E" />
      <circle cx="174" cy="98" r="14" fill="#4ADE80" />
    </svg>
  );
}

function FloatingIslandRight() {
  return (
    <svg viewBox="0 0 340 260" fill="none">
      <defs>
        <linearGradient id="isl-rock-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#634B9E" />
          <stop offset="100%" stopColor="#261D4F" />
        </linearGradient>
        <linearGradient id="isl-grass-r" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2BBFA3" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      {/* Rock underside */}
      <path
        d="M46 132 L296 132 L254 202 L192 238 L142 204 L98 228 L66 184 Z"
        fill="url(#isl-rock-r)"
      />
      {/* Lush grass cap */}
      <path
        d="M34 128 Q170 106 308 128 Q314 146 292 150 Q220 140 165 152 Q98 142 46 150 Q28 144 34 128 Z"
        fill="url(#isl-grass-r)"
      />

      {/* Swaying palm tree */}
      <path d="M132 126 Q124 82 142 54" stroke="#8C5A3C" strokeWidth="9" strokeLinecap="round" />
      <path d="M142 54 Q108 42 94 60 Q118 64 142 58" fill="#34D399" />
      <path d="M142 54 Q178 40 192 58 Q168 64 142 58" fill="#10B981" />
      <path d="M142 54 Q124 22 104 24 Q124 42 142 58" fill="#4ADE80" />
      <path d="M142 54 Q158 22 178 24 Q158 42 142 58" fill="#34D399" />

      {/* Twin crystals */}
      <polygon points="222,78 238,108 230,128 212,128 206,104" fill="#FDE68A" />
      <polygon points="222,78 238,108 222,128" fill="#F59E0B" />
      <polygon points="250,96 260,114 254,128 244,128 240,112" fill="#A78BFA" />
    </svg>
  );
}
