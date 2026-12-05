"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Code2, Lock, RotateCw, Sparkles } from "lucide-react";

// ---------------------------------------------------------------------------
// ConceptPowerCards — Collectible trading cards for the 5 CS concepts.
// Front: Block-first visual + real-world analogy + golden takeaway.
// Back (tap to flip): Real JavaScript bridge + how pro games use it.
// ---------------------------------------------------------------------------

export interface ConceptCardData {
  missionId: string; // "mission-01" .. "mission-05"
  shortId: string;   // "m1" .. "m5"
  order: number;
  concept: string;
  cardTitle: string;
  emoji: string;
  blockColor: string;
  gradient: string;
  blockText: string;
  blockValue: string;
  blockSuffix?: string;
  analogyTitle: string;
  analogyText: string;
  takeaway: string;
  jsSnippet: string;
  realGameExample: string;
}

export const CONCEPT_CARDS: ConceptCardData[] = [
  {
    missionId: "mission-01",
    shortId: "m1",
    order: 1,
    concept: "Operators",
    cardTitle: "Direction Master",
    emoji: "🧭",
    blockColor: "#236B93",
    gradient: "from-[#1A4B7C] via-[#236B93] to-[#1B2440]",
    blockText: "when UP is pressed, move by",
    blockValue: "-speed",
    analogyTitle: "Like Measuring Depth From the Ceiling",
    analogyText: "Screens count y = 0 at the very top edge — subtracting moves higher, adding moves lower.",
    takeaway: "Plus (+) and minus (-) operators control direction on a 2D game screen.",
    jsSnippet: "if (up) { dy = -speed; }\nif (down) { dy = speed; }",
    realGameExample: "Used in Mario jumps, Flappy Bird flaps, and every 2D platformer!",
  },
  {
    missionId: "mission-02",
    shortId: "m2",
    order: 2,
    concept: "Variables",
    cardTitle: "Memory Keeper",
    emoji: "🪙",
    blockColor: "#6450D2",
    gradient: "from-[#4C35B8] via-[#6450D2] to-[#1B2440]",
    blockText: "add",
    blockValue: "1",
    blockSuffix: "to score",
    analogyTitle: "Like a Scorekeeper's Whiteboard",
    analogyText: "A variable is a labelled box that remembers a number and updates it whenever you earn points.",
    takeaway: "Use += to read the old value, add to it, and store the new total back.",
    jsSnippet: "score += 1;\nreturn score;",
    realGameExample: "Powers coin counters, HP bars, timers, and Roblox leaderboards!",
  },
  {
    missionId: "mission-03",
    shortId: "m3",
    order: 3,
    concept: "Conditions",
    cardTitle: "Logic Gatekeeper",
    emoji: "⚡",
    blockColor: "#C85A25",
    gradient: "from-[#9E3F14] via-[#C85A25] to-[#1B2440]",
    blockText: "lose a life if",
    blockValue: "isColliding && !shielded",
    analogyTitle: "Like a Smart Security Gate",
    analogyText: "The gate only opens when BOTH checks say YES: touching an obstacle AND NOT holding a shield.",
    takeaway: "! flips true ↔ false, and && (AND) requires both conditions to be true.",
    jsSnippet: "if (isColliding && !shielded) {\n  return true;\n}",
    realGameExample: "Decides damage hits, locked doors, and win/lose checks in every game!",
  },
  {
    missionId: "mission-04",
    shortId: "m4",
    order: 4,
    concept: "Loops",
    cardTitle: "Wave Summoner",
    emoji: "🌀",
    blockColor: "#198563",
    gradient: "from-[#106349] via-[#198563] to-[#1B2440]",
    blockText: "repeat",
    blockValue: "5",
    blockSuffix: "times to spawn obstacles",
    analogyTitle: "Like a Repeat Playlist",
    analogyText: "Instead of writing the same instruction 5 times, a loop counts 0, 1, 2, 3, 4 and stops automatically.",
    takeaway: "Loops repeat code cleanly while a counter stays below the limit.",
    jsSnippet: "for (let i = 0; i < 5; i++) {\n  spawnObstacle(i);\n}",
    realGameExample: "Spawns enemy waves, starfields, tile maps, and particle bursts!",
  },
  {
    missionId: "mission-05",
    shortId: "m5",
    order: 5,
    concept: "Functions",
    cardTitle: "Shield Engineer",
    emoji: "🛡️",
    blockColor: "#AB488A",
    gradient: "from-[#822E66] via-[#AB488A] to-[#1B2440]",
    blockText: "can shield block? return",
    blockValue: "shieldActive",
    analogyTitle: "Like a Smart Vending Machine",
    analogyText: "Pass live input (parameter) into the machine, and it hands back (returns) the exact right answer.",
    takeaway: "Returning a parameter makes one reusable function handle every situation.",
    jsSnippet: "function canBlockDamage(shieldActive) {\n  return shieldActive;\n}",
    realGameExample: "Organizes power-ups, combat math, and AI decisions across huge games!",
  },
];

export function getConceptCard(missionOrShortId: string): ConceptCardData | undefined {
  return CONCEPT_CARDS.find(
    (c) => c.missionId === missionOrShortId || c.shortId === missionOrShortId
  );
}

/** Interactive flippable Concept Power Card (front = Blocks + Analogy, back = Real JS). */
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
        className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-navy/15 bg-cream-paper/60 text-center ${
          compact ? "p-4" : "min-h-[260px] p-5"
        }`}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy/10 text-navy/40">
          <Lock size={20} aria-hidden="true" />
        </span>
        <p className="mt-3 font-display text-xs font-black uppercase tracking-widest text-navy/40">
          Card #0{card.order} · {card.concept}
        </p>
        <p className="mt-1 text-xs font-semibold text-navy/50">
          Solve Mission 0{card.order} to unlock this Power Card!
        </p>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      onClick={() => setFlipped((f) => !f)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      aria-label={`${card.concept} Concept Power Card — click to ${flipped ? "see block analogy" : "see real JavaScript"}`}
      className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#FFC93C]/50 bg-gradient-to-br ${card.gradient} text-white shadow-[0_14px_30px_rgba(27,36,64,0.22)] ${
        compact ? "p-4" : "min-h-[265px] p-5"
      }`}
    >
      {/* Subtle foil shine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl transition-opacity group-hover:opacity-90"
      />

      {/* Card Header */}
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFC93C]">
          <Sparkles size={10} aria-hidden="true" />
          #0{card.order} · {card.concept}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/90">
          <RotateCw size={10} aria-hidden="true" />
          {flipped ? "Block Side" : "Flip for JS"}
        </span>
      </div>

      {/* Front vs Back body */}
      {!flipped ? (
        <div className="relative mt-3 flex flex-1 flex-col justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl shadow-inner">
              {card.emoji}
            </span>
            <div>
              <h3 className="font-display text-base font-black leading-tight text-white">
                {card.cardTitle}
              </h3>
              <p className="text-[11px] font-bold text-[#FFE58F]">{card.analogyTitle}</p>
            </div>
          </div>

          {/* Matching Block Chip */}
          <div
            style={{ backgroundColor: card.blockColor }}
            className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-white/25 px-3 py-1.5 font-display text-[11px] font-extrabold text-white shadow-sm"
          >
            <span>{card.blockText}</span>
            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-black text-navy">
              {card.blockValue}
            </span>
            {card.blockSuffix && <span>{card.blockSuffix}</span>}
          </div>

          <p className="text-xs font-medium leading-relaxed text-white/85">
            {card.analogyText}
          </p>
        </div>
      ) : (
        <div className="relative mt-3 flex flex-1 flex-col justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs font-black text-[#6EE7B7]">
            <Code2 size={14} aria-hidden="true" />
            Real JavaScript Behind the Block
          </div>

          <pre className="overflow-x-auto rounded-xl border border-white/15 bg-[#0E1128]/90 p-3 font-mono text-xs leading-relaxed text-emerald-200">
            {card.jsSnippet}
          </pre>

          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#FFE58F]">In Real Games:</p>
            <p className="font-medium leading-snug text-white/85">{card.realGameExample}</p>
          </div>
        </div>
      )}

      {/* Bottom golden rule */}
      <div className="relative mt-3 border-t border-white/15 pt-2 text-[11px] font-bold text-white/90">
        {card.takeaway}
      </div>
    </motion.div>
  );
}
