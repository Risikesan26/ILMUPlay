"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, Gamepad2, Lock, Puzzle, RotateCw, Sparkles, Zap } from "lucide-react";

// ---------------------------------------------------------------------------
// ConceptPowerCards — Holographic collectible trading cards (minimal words!).
// Front: Foil frame, rarity & power badge, vector SVG emblem, title, 1 block.
// Back (tap to flip): Real JS snippet + crisp 1-line rule + game tag.
// ---------------------------------------------------------------------------

export interface ConceptCardData {
  missionId: string;
  shortId: string;
  order: number;
  concept: string;
  cardTitle: string;
  rarity: "RARE" | "SUPER" | "EPIC" | "ULTRA" | "LEGEND";
  powerRating: number;
  blockColor: string;
  foilRing: string;
  bgGradient: string;
  artBg: string;
  glowColor: string;
  blockText: string;
  blockValue: string;
  blockSuffix?: string;
  shortRule: string;
  jsSnippet: string;
  gameTag: string;
}

export const CONCEPT_CARDS: ConceptCardData[] = [
  {
    missionId: "mission-01",
    shortId: "m1",
    order: 1,
    concept: "Operators",
    cardTitle: "Sky Navigator",
    rarity: "RARE",
    powerRating: 85,
    blockColor: "#236B93",
    foilRing: "from-[#7DD3FC] via-[#38BDF8] to-[#818CF8]",
    bgGradient: "from-[#0E1E3A] via-[#17355E] to-[#0E132B]",
    artBg: "from-[#0EA5E9]/40 via-[#38BDF8]/15 to-[#172554]/85",
    glowColor: "bg-[#38BDF8]/30",
    blockText: "UP → move by",
    blockValue: "-speed",
    shortRule: "Top is 0 · Minus flies UP, plus drops DOWN.",
    jsSnippet: "if (up) { dy = -speed; }\nif (down) { dy = speed; }",
    gameTag: "Mario · Flappy Bird",
  },
  {
    missionId: "mission-02",
    shortId: "m2",
    order: 2,
    concept: "Variables",
    cardTitle: "Score Keeper",
    rarity: "SUPER",
    powerRating: 88,
    blockColor: "#6450D2",
    foilRing: "from-[#FFE58F] via-[#C4B5FD] to-[#7C3AED]",
    bgGradient: "from-[#21154E] via-[#38237D] to-[#121030]",
    artBg: "from-[#A78BFA]/40 via-[#FFC93C]/15 to-[#1E1B4B]/85",
    glowColor: "bg-[#A78BFA]/30",
    blockText: "add",
    blockValue: "1",
    blockSuffix: "to score",
    shortRule: "A labelled memory box that saves & updates values.",
    jsSnippet: "score += 1;\nreturn score;",
    gameTag: "Roblox · Coin Counters",
  },
  {
    missionId: "mission-03",
    shortId: "m3",
    order: 3,
    concept: "Conditions",
    cardTitle: "Logic Guardian",
    rarity: "EPIC",
    powerRating: 92,
    blockColor: "#C85A25",
    foilRing: "from-[#FDE68A] via-[#FB923C] to-[#F43F5E]",
    bgGradient: "from-[#421811] via-[#752B15] to-[#1D1024]",
    artBg: "from-[#F97316]/40 via-[#FACC15]/15 to-[#2D1122]/85",
    glowColor: "bg-[#FB923C]/30",
    blockText: "hit if",
    blockValue: "isColliding && !shielded",
    shortRule: "! flips true/false · && needs BOTH to be true.",
    jsSnippet: "if (isColliding && !shielded) {\n  return true;\n}",
    gameTag: "Damage · Boss Gates",
  },
  {
    missionId: "mission-04",
    shortId: "m4",
    order: 4,
    concept: "Loops",
    cardTitle: "Storm Summoner",
    rarity: "ULTRA",
    powerRating: 95,
    blockColor: "#198563",
    foilRing: "from-[#A7F3D0] via-[#2DD4BF] to-[#38BDF8]",
    bgGradient: "from-[#0B322A] via-[#125546] to-[#0E1A30]",
    artBg: "from-[#2BBFA3]/40 via-[#6EE7B7]/15 to-[#0D2433]/85",
    glowColor: "bg-[#2DD4BF]/30",
    blockText: "repeat",
    blockValue: "5",
    blockSuffix: "times",
    shortRule: "Repeats one action cleanly until the counter hits 5.",
    jsSnippet: "for (let i = 0; i < 5; i++) {\n  spawnObstacle(i);\n}",
    gameTag: "Enemy Waves · Starfields",
  },
  {
    missionId: "mission-05",
    shortId: "m5",
    order: 5,
    concept: "Functions",
    cardTitle: "Aegis Engineer",
    rarity: "LEGEND",
    powerRating: 99,
    blockColor: "#AB488A",
    foilRing: "from-[#FDE047] via-[#F472B6] to-[#C084FC]",
    bgGradient: "from-[#3D1437] via-[#6B215B] to-[#171234]",
    artBg: "from-[#EC4899]/35 via-[#FACC15]/20 to-[#24123A]/85",
    glowColor: "bg-[#F472B6]/35",
    blockText: "shield → return",
    blockValue: "shieldActive",
    shortRule: "Pass input in, return the live answer to the game.",
    jsSnippet: "function canBlockDamage(shieldActive) {\n  return shieldActive;\n}",
    gameTag: "Power-Ups · Game AI",
  },
];

export function getConceptCard(missionOrShortId: string): ConceptCardData | undefined {
  return CONCEPT_CARDS.find(
    (c) => c.missionId === missionOrShortId || c.shortId === missionOrShortId
  );
}

/** Pure-vector illustrated SVG emblem for each CS concept (crisp at all DPIs). */
function CardEmblemArt({ shortId }: { shortId: string }) {
  switch (shortId) {
    case "m1": // Sky Navigator — Golden Wau Kite + Vector Up/Down Chevrons
      return (
        <svg viewBox="0 0 180 110" className="h-full w-full" aria-hidden="true">
          {/* Speed wind arcs */}
          <path d="M16 30 H44 M136 80 H164 M20 82 H38" stroke="#7DD3FC" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
          {/* Sparkle stars */}
          <path d="M148 20 L150 25 L155 27 L150 29 L148 34 L146 29 L141 27 L146 25 Z" fill="#FFE58F" opacity="0.9" />
          {/* Up arrow (-y) */}
          <g transform="translate(30 22)">
            <rect x="0" y="0" width="28" height="44" rx="9" fill="#064E3B" fillOpacity="0.65" stroke="#6EE7B7" strokeWidth="1.5" />
            <path d="M14 33 V11 M14 11 L7 18 M14 11 L21 18" stroke="#6EE7B7" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <text x="14" y="61" textAnchor="middle" fill="#6EE7B7" fontSize="13" fontWeight="900" fontFamily="monospace">-y</text>
          </g>
          {/* Radiant Wau Kite */}
          <g transform="translate(66 10)">
            <circle cx="24" cy="38" r="30" fill="#38BDF8" opacity="0.18" />
            <path d="M24 2 L48 26 L24 84 L0 26 Z" fill="#F4711C" stroke="#FFE58F" strokeWidth="2" />
            <path d="M24 2 L48 26 L24 40 L0 26 Z" fill="#FFC93C" />
            <path d="M24 2 V84 M0 26 H48" stroke="#FFF8EE" strokeWidth="2" opacity="0.9" />
            <circle cx="24" cy="26" r="5" fill="#1B2440" stroke="#FFE58F" strokeWidth="2" />
          </g>
          {/* Down arrow (+y) */}
          <g transform="translate(122 22)">
            <rect x="0" y="0" width="28" height="44" rx="9" fill="#7C2D12" fillOpacity="0.65" stroke="#FDBA74" strokeWidth="1.5" />
            <path d="M14 11 V33 M14 33 L7 26 M14 33 L21 26" stroke="#FDBA74" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <text x="14" y="61" textAnchor="middle" fill="#FDBA74" fontSize="13" fontWeight="900" fontFamily="monospace">+y</text>
          </g>
        </svg>
      );

    case "m2": // Score Keeper — Glowing Memory Cube + Floating Coins
      return (
        <svg viewBox="0 0 180 110" className="h-full w-full" aria-hidden="true">
          <circle cx="90" cy="55" r="42" fill="#A78BFA" opacity="0.18" />
          {/* Floating Gold Coins */}
          <g transform="translate(24 20)">
            <circle cx="14" cy="14" r="13" fill="#FFC93C" stroke="#F4711C" strokeWidth="2.5" />
            <text x="14" y="18" textAnchor="middle" fill="#1B2440" fontSize="11" fontWeight="900">+1</text>
          </g>
          <circle cx="142" cy="30" r="10" fill="#FFE58F" stroke="#F4711C" strokeWidth="2" />
          <circle cx="152" cy="70" r="6" fill="#FFC93C" opacity="0.8" />
          <path d="M32 76 L34 81 L39 83 L34 85 L32 90 L30 85 L25 83 L30 81 Z" fill="#FFE58F" />
          {/* Memory Vault Cube */}
          <rect x="58" y="22" width="64" height="66" rx="16" fill="#6450D2" stroke="#FFE58F" strokeWidth="3" />
          <rect x="66" y="30" width="48" height="50" rx="10" fill="#141336" />
          <text x="90" y="47" textAnchor="middle" fill="#C4B5FD" fontSize="9" fontWeight="900" fontFamily="monospace" letterSpacing="1">SCORE</text>
          <text x="90" y="70" textAnchor="middle" fill="#FFC93C" fontSize="22" fontWeight="900" fontFamily="monospace">01</text>
        </svg>
      );

    case "m3": // Logic Guardian — Pure-Vector Collision Star + Shield + AND Gate
      return (
        <svg viewBox="0 0 180 110" className="h-full w-full" aria-hidden="true">
          <circle cx="90" cy="52" r="40" fill="#FB923C" opacity="0.18" />
          {/* Circuit energy lines */}
          <path d="M48 44 H68 M112 44 H132 M90 74 V96" stroke="#FDE68A" strokeWidth="3.5" strokeLinecap="round" />
          {/* Left Node: Pure-vector Collision Burst */}
          <circle cx="34" cy="44" r="17" fill="#991B1B" stroke="#FCA5A5" strokeWidth="2.5" />
          <path
            d="M34 32 L37 39 L44 38 L39 44 L43 51 L36 48 L34 55 L32 48 L25 51 L29 44 L24 38 L31 39 Z"
            fill="#FACC15"
            stroke="#EF4444"
            strokeWidth="1.2"
          />
          {/* Right Node: Pure-vector Shield */}
          <circle cx="146" cy="44" r="17" fill="#065F46" stroke="#6EE7B7" strokeWidth="2.5" />
          <path
            d="M146 33 L154 37 V45 C154 50 150 54 146 56 C142 54 138 50 138 45 V37 Z"
            fill="#2DD4BF"
            stroke="#ECFDF5"
            strokeWidth="1.5"
          />
          {/* Center Radiant Logic Crest */}
          <path
            d="M90 16 L114 28 V50 C114 65 103 75 90 81 C77 75 66 65 66 50 V28 Z"
            fill="#C85A25"
            stroke="#FDE68A"
            strokeWidth="3"
          />
          <text x="90" y="55" textAnchor="middle" fill="#FFF" fontSize="18" fontWeight="900" fontFamily="monospace">&amp;&amp;</text>
        </svg>
      );

    case "m4": // Storm Summoner — Glowing Orbital Loop Ring ×5
      return (
        <svg viewBox="0 0 180 110" className="h-full w-full" aria-hidden="true">
          <circle cx="90" cy="55" r="44" fill="#2DD4BF" opacity="0.16" />
          {/* Outer dashed orbital loop */}
          <circle cx="90" cy="55" r="35" fill="none" stroke="#6EE7B7" strokeWidth="4" strokeDasharray="18 9" />
          <circle cx="90" cy="55" r="22" fill="#198563" stroke="#FFE58F" strokeWidth="3" />
          <text x="90" y="61" textAnchor="middle" fill="#FFF" fontSize="18" fontWeight="900" fontFamily="monospace">×5</text>
          {/* 5 Golden Orbiting Storm Nodes */}
          {[
            [90, 16],
            [127, 42],
            [113, 84],
            [67, 84],
            [53, 42],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="7" fill="#FFC93C" stroke="#0B322A" strokeWidth="2.5" />
          ))}
        </svg>
      );

    default: // m5: Aegis Engineer — Legendary Radiant Shield Core + Data Beams
      return (
        <svg viewBox="0 0 180 110" className="h-full w-full" aria-hidden="true">
          <circle cx="90" cy="55" r="44" fill="#F472B6" opacity="0.2" />
          {/* Input / Output energy beams */}
          <path d="M16 55 H54 M126 55 H162" stroke="#F9A8D4" strokeWidth="4" strokeLinecap="round" strokeDasharray="7 6" />
          <polygon points="166,55 155,48 155,62" fill="#6EE7B7" />
          <circle cx="20" cy="55" r="5" fill="#FDE047" />
          {/* Sparkles */}
          <path d="M40 24 L42 29 L47 31 L42 33 L40 38 L38 33 L33 31 L38 29 Z" fill="#FDE047" />
          <path d="M140 72 L142 76 L146 78 L142 80 L140 84 L138 80 L134 78 L138 76 Z" fill="#FDE047" />
          {/* Radiant Shield Core */}
          <path
            d="M90 16 L122 30 V56 C122 74 108 86 90 94 C72 86 58 74 58 56 V30 Z"
            fill="#AB488A"
            stroke="#FDE047"
            strokeWidth="3.2"
          />
          <path
            d="M90 25 L113 35 V55 C113 68 103 77 90 84 C77 77 67 68 67 55 V35 Z"
            fill="#2E1038"
            fillOpacity="0.45"
          />
          <path
            d="M78 55 L86 64 L104 44"
            stroke="#6EE7B7"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );
  }
}

/** Holographic collectible Concept Power Card — visual first, minimal words. */
export function ConceptPowerCard({
  card,
  unlocked,
  compact = false,
}: {
  card: ConceptCardData;
  unlocked: boolean;
  compact?: boolean;
}) {
  const [flipped, setFlipped] = useState(false);

  if (!unlocked) {
    return (
      <div
        className={`relative flex flex-col items-center justify-between overflow-hidden rounded-[1.75rem] border-2 border-navy/15 bg-gradient-to-br from-[#1C2142] via-[#252B54] to-[#151833] text-center text-white shadow-sm ${
          compact ? "p-4" : "min-h-[290px] p-5"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:14px_14px]"
        />
        <div className="relative flex w-full items-center justify-between">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white/55">
            #0{card.order} · {card.concept}
          </span>
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-[9px] font-black tracking-widest text-white/35">
            {card.rarity}
          </span>
        </div>

        <div className="relative my-4 flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-white/45 shadow-inner">
            <Lock size={26} aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-base font-black tracking-wide text-white/45">
            ???
          </p>
        </div>

        <span className="relative rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] font-extrabold text-white/65">
          Beat Mission 0{card.order}
        </span>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      onClick={() => setFlipped((f) => !f)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      aria-label={`${card.cardTitle} (${card.concept}) Power Card — tap to flip`}
      className={`group relative cursor-pointer rounded-[1.75rem] bg-gradient-to-br ${card.foilRing} p-[3px] shadow-[0_16px_34px_rgba(20,24,52,0.28)]`}
    >
      <div
        className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[1.58rem] bg-gradient-to-br ${card.bgGradient} text-white ring-1 ring-inset ring-white/20 ${
          compact ? "p-4" : "min-h-[290px] p-4"
        }`}
      >
        {/* Subtle TCG foil dot texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:16px_16px] opacity-40"
        />

        {/* Ambient radial card glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full ${card.glowColor} blur-2xl transition-transform duration-500 group-hover:scale-125`}
        />

        {/* Diagonal holographic foil sweep on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-12 -left-1/2 w-1/2 rotate-12 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[320%]"
        />

        {/* Top Bar: Concept ID + Rarity + Power Stat */}
        <div className="relative flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFE58F]">
            <Sparkles size={10} aria-hidden="true" />
            #0{card.order} · {card.concept}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-black tracking-widest text-white/80">
              {card.rarity}
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFC93C]/20 px-2 py-0.5 text-[10px] font-black text-[#FFC93C]">
              <Zap size={10} fill="currentColor" aria-hidden="true" />
              {card.powerRating}
            </span>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {!flipped ? (
            /* ===== FRONT: Visual Emblem + Title + 1 Power Block ===== */
            <motion.div
              key="front"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="relative mt-3 flex flex-1 flex-col justify-between gap-3"
            >
              {/* Framed Foil Artwork Window */}
              <div
                className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br ${card.artBg} shadow-inner ${
                  compact ? "h-28" : "h-32"
                }`}
              >
                <CardEmblemArt shortId={card.shortId} />
              </div>

              {/* Card Title + Single Blockly Power Chip */}
              <div className="space-y-2 text-center">
                <h3 className="font-display text-xl font-black tracking-tight text-white drop-shadow-xs">
                  {card.cardTitle}
                </h3>

                <div
                  style={{ backgroundColor: card.blockColor }}
                  className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-xl border-2 border-white/30 px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-md"
                >
                  <Puzzle size={12} className="shrink-0 opacity-85" aria-hidden="true" />
                  <span>{card.blockText}</span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-black text-navy">
                    {card.blockValue}
                  </span>
                  {card.blockSuffix && <span>{card.blockSuffix}</span>}
                </div>
              </div>

              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-white/55">
                <RotateCw size={10} aria-hidden="true" />
                Block Side · Flip for JS
              </div>
            </motion.div>
          ) : (
            /* ===== BACK: JavaScript + Ultra-Short Rule + Game Tag ===== */
            <motion.div
              key="back"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="relative mt-3 flex flex-1 flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-black text-[#6EE7B7]">
                <Code2 size={14} aria-hidden="true" />
                JavaScript
              </div>

              <pre className="overflow-x-auto rounded-xl border border-emerald-400/25 bg-[#090C1E]/95 p-3 font-mono text-xs leading-relaxed text-emerald-200 shadow-inner">
                {card.jsSnippet}
              </pre>

              <p className="text-xs font-bold leading-snug text-white/90">
                {card.shortRule}
              </p>

              <div className="flex items-center justify-between border-t border-white/15 pt-2 text-[10px] font-extrabold text-[#FFE58F]">
                <span className="inline-flex items-center gap-1">
                  <Gamepad2 size={12} aria-hidden="true" />
                  {card.gameTag}
                </span>
                <span className="inline-flex items-center gap-1 text-white/55">
                  <RotateCw size={10} aria-hidden="true" />
                  Flip for Blocks
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
