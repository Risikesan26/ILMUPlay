"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Code2,
  Coins,
  Compass,
  Lock,
  Navigation,
  Play,
  Puzzle,
  Repeat,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { conceptLabels, games, missions } from "@/lib/game-data";
import { GameArt, XpCoin } from "@/components/artwork";

// ---------------------------------------------------------------------------
// MISSIONS TAB (/home) — Interactive Game Overworld Map (Mario World / Switch
// stage-select feel, zero generic SaaS boxes, fits cleanly in one viewport).
//
// Top: 3-World Switcher tabs (Wau Adventure live map + Rimba & Penang peeks)
// Center: Illustrated Malaysian Sky-Island Overworld with winding flight path,
//         animated Wau Bulan player marker, and 5 clickable island nodes.
// Bottom: Docked Arcade Stage Briefing Bar for whichever island is selected.
// ---------------------------------------------------------------------------

interface MapNodeConfig {
  xPct: number;
  yPct: number;
  color: string;
  glow: string;
  gradient: string;
  Icon: typeof Navigation;
  islandName: string;
}

const STAGE_NODES: MapNodeConfig[] = [
  {
    xPct: 11,
    yPct: 64,
    color: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.55)",
    gradient: "from-[#38BDF8] to-[#236B93]",
    Icon: Navigation,
    islandName: "Wind Peak",
  },
  {
    xPct: 30.5,
    yPct: 32,
    color: "#A78BFA",
    glow: "rgba(167, 139, 250, 0.55)",
    gradient: "from-[#A78BFA] to-[#6450D2]",
    Icon: Coins,
    islandName: "Coin Ridge",
  },
  {
    xPct: 50,
    yPct: 66,
    color: "#FB923C",
    glow: "rgba(251, 146, 60, 0.55)",
    gradient: "from-[#FB923C] to-[#C85A25]",
    Icon: Zap,
    islandName: "Logic Gate",
  },
  {
    xPct: 69.5,
    yPct: 30,
    color: "#2DD4BF",
    glow: "rgba(45, 212, 191, 0.55)",
    gradient: "from-[#2DD4BF] to-[#198563]",
    Icon: Repeat,
    islandName: "Storm Loop",
  },
  {
    xPct: 89,
    yPct: 56,
    color: "#F472B6",
    glow: "rgba(244, 114, 182, 0.6)",
    gradient: "from-[#FDE047] via-[#F472B6] to-[#AB488A]",
    Icon: Shield,
    islandName: "Aegis Citadel",
  },
];

// Cubic Bézier segments connecting the 5 nodes in viewBox 0 0 1000 320
const FLIGHT_SEGMENTS = [
  "M 110 205 C 190 205, 225 102, 305 102",
  "M 305 102 C 385 102, 420 211, 500 211",
  "M 500 211 C 580 211, 615 96, 695 96",
  "M 695 96 C 775 96, 810 179, 890 179",
];

/** Crisp vector Wau Bulan kite hovering above the player's active island node. */
function FloatingWauMarker() {
  return (
    <motion.div
      aria-hidden="true"
      animate={{ y: [0, -7, 0], rotate: [-4, 4, -4] }}
      transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
      className="pointer-events-none absolute -top-11 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
    >
      <svg width="42" height="44" viewBox="0 0 48 52" fill="none">
        {/* Glow */}
        <circle cx="24" cy="20" r="18" fill="#FFC93C" opacity="0.22" />
        {/* Wau Bulan silhouette */}
        <path d="M24 2 L44 17 L24 44 L4 17 Z" fill="#F4711C" stroke="#FFF8EE" strokeWidth="2" />
        <path d="M24 2 L44 17 L24 25 L4 17 Z" fill="#FFC93C" />
        <path d="M12 34 Q24 46 36 34" stroke="#FFE58F" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M24 2 V44 M4 17 H44" stroke="#FFF8EE" strokeWidth="1.5" opacity="0.85" />
        <circle cx="24" cy="17" r="3" fill="#1B2440" />
      </svg>
    </motion.div>
  );
}

/** Atmospheric Kelantan twilight sky, clouds, stars, and paddy hills backdrop. */
function OverworldBackdropSVG() {
  return (
    <svg
      viewBox="0 0 1000 340"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="owSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#12163A" />
          <stop offset="52%" stopColor="#232B66" />
          <stop offset="85%" stopColor="#3B3A7C" />
          <stop offset="100%" stopColor="#1E2556" />
        </linearGradient>
        <radialGradient id="owSun" cx="76%" cy="24%" r="36%">
          <stop offset="0%" stopColor="#FFC93C" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#F4711C" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#12163A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="owHillBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#28356D" />
          <stop offset="100%" stopColor="#171E45" />
        </linearGradient>
        <linearGradient id="owHillFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F5E5B" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#13193B" />
        </linearGradient>
      </defs>

      <rect width="1000" height="340" fill="url(#owSky)" />
      <rect width="1000" height="340" fill="url(#owSun)" />

      {/* Crescent Moon */}
      <g transform="translate(835 34)" opacity="0.85">
        <circle cx="18" cy="18" r="15" fill="#FFE58F" />
        <circle cx="24" cy="14" r="13" fill="#1F265C" />
      </g>

      {/* Twinkling stars */}
      {[
        [64, 42, 2.2],
        [152, 72, 1.6],
        [238, 36, 2],
        [418, 48, 2.4],
        [562, 34, 1.8],
        [635, 68, 1.5],
        [758, 52, 2.1],
        [925, 44, 1.8],
        [956, 92, 1.5],
      ].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#FFE58F" opacity={i % 2 === 0 ? 0.75 : 0.45} />
      ))}

      {/* Soft stylized clouds */}
      <g fill="#FFFFFF" opacity="0.08">
        <path d="M55 125 C55 113 68 107 79 111 C86 101 105 101 112 112 C123 111 132 119 130 128 H55 Z" />
        <path d="M390 88 C390 77 403 71 414 75 C422 65 442 66 449 77 C460 76 468 83 466 92 H390 Z" />
        <path d="M740 132 C740 121 752 116 763 119 C771 110 790 111 796 121 C807 120 815 127 813 135 H740 Z" />
      </g>

      {/* Distant Malaysian mountains */}
      <path
        d="M0 285 Q130 220 270 262 T560 245 T840 264 T1000 232 V340 H0 Z"
        fill="url(#owHillBack)"
      />

      {/* Foreground rolling emerald paddy hills */}
      <path
        d="M0 306 Q190 264 380 296 T760 284 T1000 298 V340 H0 Z"
        fill="url(#owHillFront)"
      />
    </svg>
  );
}

export default function PlayPage() {
  const { progress } = useProgress();

  const wau = games.find((g) => g.id === "wau-adventure")!;
  const done = wau.missionIds.filter(
    (id) => progress[id]?.status === "completed"
  ).length;
  const allCompleted = done >= missions.length;

  const currentMission =
    missions.find((m) => progress[m.id]?.status === "in-progress") ??
    missions.find((m) => progress[m.id]?.status === "available") ??
    missions.slice(-1)[0];

  const [activeWorldId, setActiveWorldId] = useState<string>("wau-adventure");
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);

  const selectedMission =
    missions.find((m) => m.id === selectedMissionId) ?? currentMission;
  const selectedIndex = Math.max(
    0,
    missions.findIndex((m) => m.id === selectedMission.id)
  );
  const selectedTheme = STAGE_NODES[selectedIndex] ?? STAGE_NODES[0];
  const selectedStatus = progress[selectedMission.id]?.status ?? "locked";
  const selectedCompleted = selectedStatus === "completed";
  const selectedLocked = selectedStatus === "locked";
  const SelectedIcon = selectedTheme.Icon;

  const activeWorld = games.find((g) => g.id === activeWorldId) ?? wau;
  const isWauWorld = activeWorld.id === "wau-adventure";

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-6">
      {/* ===== 1. WORLD SELECTOR RAIL (Game Cartridge Switcher) ===== */}
      <div
        role="tablist"
        aria-label="Choose a Malaysian game world"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          {games.map((world, idx) => {
            const active = activeWorldId === world.id;
            const playable = world.availability === "available";
            return (
              <button
                key={world.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveWorldId(world.id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-xs font-black transition-all sm:text-sm ${
                  active
                    ? "border-adventure-navy bg-adventure-navy text-white shadow-[0_8px_20px_rgba(27,36,64,0.22)]"
                    : "border-navy/10 bg-white text-navy/65 hover:border-primary/35 hover:text-navy"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-lg text-[10px] font-black ${
                    active
                      ? "bg-[#FFC93C] text-[#1B2440]"
                      : "bg-navy/10 text-navy/55"
                  }`}
                >
                  W{idx + 1}
                </span>
                <span>{world.title}</span>
                {playable ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      active
                        ? "bg-emerald-400/20 text-emerald-300"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {done}/{missions.length}
                  </span>
                ) : (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                      active
                        ? "bg-white/15 text-[#FFE58F]"
                        : "bg-navy/5 text-navy/45"
                    }`}
                  >
                    Soon
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Dual Mode Indicator */}
        <div className="hidden items-center gap-1.5 rounded-full border border-navy/10 bg-white px-3.5 py-1.5 text-xs font-extrabold text-navy/70 shadow-2xs sm:inline-flex">
          <Puzzle size={13} className="text-primary" aria-hidden="true" />
          Block Coding
          <span className="text-navy/25">+</span>
          <Code2 size={13} className="text-tangerine-deep" aria-hidden="true" />
          JavaScript
        </div>
      </div>

      {/* ===== 2. INTERACTIVE GAME WORLD CONSOLE ===== */}
      <AnimatePresence mode="wait">
        {isWauWorld ? (
          <motion.section
            key="wau-overworld"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            aria-label="Wau Adventure overworld map"
            className="overflow-hidden rounded-[2rem] border-2 border-adventure-navy/20 bg-[#141838] text-white shadow-[0_22px_54px_rgba(20,24,56,0.28)]"
          >
            {/* === TOP HUD BAR INSIDE THE MAP === */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#101432]/85 px-5 py-3 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFC93C] to-[#F4711C] text-[#1B2440] shadow">
                  <Compass size={17} aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-display text-base font-black leading-tight text-white sm:text-lg">
                    Wau Adventure · Sky Map
                  </h1>
                  <p className="text-[11px] font-semibold text-white/60">
                    Tap any island to inspect its mission, then launch on ILMUplay Go!
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-300">
                  <Trophy size={13} aria-hidden="true" />
                  {allCompleted ? "All 5 Stages Cleared!" : `${done} of ${missions.length} Cleared`}
                </span>
                <Link
                  href="/games/wau-adventure"
                  className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-extrabold text-white/85 transition-colors hover:bg-white/20 sm:inline-flex"
                >
                  Game Guide
                </Link>
              </div>
            </div>

            {/* === SKY-ISLAND INTERACTIVE MAP STAGE (Desktop curved flight map) === */}
            <div className="relative hidden h-[330px] w-full overflow-hidden md:block">
              <OverworldBackdropSVG />

              {/* Curved SVG Flight Path connecting all 5 islands */}
              <svg
                viewBox="0 0 1000 320"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {/* Base dashed starlight flight trail */}
                {FLIGHT_SEGMENTS.map((d, idx) => (
                  <path
                    key={`base-${idx}`}
                    d={d}
                    fill="none"
                    stroke="rgba(255,255,255,0.24)"
                    strokeWidth="5"
                    strokeDasharray="10 10"
                    strokeLinecap="round"
                  />
                ))}

                {/* Lit golden trail for every cleared segment */}
                {FLIGHT_SEGMENTS.map((d, idx) => {
                  const unlockedSegment = idx < done;
                  if (!unlockedSegment) return null;
                  return (
                    <path
                      key={`lit-${idx}`}
                      d={d}
                      fill="none"
                      stroke="#FFC93C"
                      strokeWidth="5"
                      strokeLinecap="round"
                      style={{ filter: "drop-shadow(0 0 8px rgba(255, 201, 60, 0.75))" }}
                    />
                  );
                })}
              </svg>

              {/* 5 Interactive Floating Island Stage Nodes */}
              {missions.map((m, idx) => {
                const node = STAGE_NODES[idx];
                const Icon = node.Icon;
                const status = progress[m.id]?.status ?? "locked";
                const isCompleted = status === "completed";
                const isCurrent = !allCompleted && currentMission.id === m.id;
                const isLocked = status === "locked";
                const isSelected = selectedMission.id === m.id;

                return (
                  <div
                    key={m.id}
                    style={{ left: `${node.xPct}%`, top: `${node.yPct}%` }}
                    className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                  >
                    {/* Animated Wau Bulan hovering over the player's current stage */}
                    {(isCurrent || (allCompleted && idx === missions.length - 1)) && (
                      <FloatingWauMarker />
                    )}

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setSelectedMissionId(m.id)}
                      aria-label={`Stage 0${m.order}: ${m.title} (${conceptLabels[m.programmingConcept]}) — ${status}`}
                      aria-pressed={isSelected}
                      className="group relative flex cursor-pointer flex-col items-center focus:outline-none"
                    >
                      {/* Selected Reticle Ring */}
                      {isSelected && (
                        <motion.span
                          layoutId="selected-island-ring"
                          aria-hidden="true"
                          className="absolute -inset-2.5 rounded-full border-2 border-dashed border-[#FFE58F]"
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 14, ease: "linear" }}
                        />
                      )}

                      {/* Pulsing Beacon for Current Mission */}
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-2 animate-ping rounded-full opacity-35"
                          style={{ backgroundColor: node.color }}
                        />
                      )}

                      {/* Floating Medallion Node */}
                      <span
                        style={{
                          boxShadow: !isLocked ? `0 10px 26px ${node.glow}` : undefined,
                        }}
                        className={`relative flex h-16 w-16 items-center justify-center rounded-full border-[3px] transition-all ${
                          isCompleted
                            ? "border-[#A7F3D0] bg-gradient-to-br from-[#34D399] to-[#059669] text-white"
                            : isCurrent
                              ? `border-[#FFE58F] bg-gradient-to-br ${node.gradient} text-white`
                              : "border-white/20 bg-[#1B214A]/90 text-white/45 group-hover:border-white/45 group-hover:text-white/75"
                        }`}
                      >
                        {isCompleted ? (
                          <Check size={26} strokeWidth={3.2} aria-hidden="true" />
                        ) : isLocked ? (
                          <Lock size={20} aria-hidden="true" />
                        ) : (
                          <Icon size={24} strokeWidth={2.5} aria-hidden="true" />
                        )}

                        {/* Stage Number Pill */}
                        <span
                          className={`absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#141838] font-display text-[10px] font-black ${
                            isCompleted
                              ? "bg-[#FFE58F] text-[#141838]"
                              : isCurrent
                                ? "bg-tangerine text-white"
                                : "bg-[#2C3366] text-white/70"
                          }`}
                        >
                          {m.order}
                        </span>
                      </span>

                      {/* Floating Island Nameplate */}
                      <span
                        className={`mt-2.5 whitespace-nowrap rounded-full border px-3 py-0.5 font-display text-xs font-black shadow-md backdrop-blur-sm transition-colors ${
                          isSelected
                            ? "border-[#FFE58F] bg-[#141838] text-[#FFE58F]"
                            : isLocked
                              ? "border-white/10 bg-[#141838]/75 text-white/55"
                              : "border-white/20 bg-[#141838]/85 text-white"
                        }`}
                      >
                        {node.islandName}
                      </span>
                      <span className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white/60">
                        {conceptLabels[m.programmingConcept]}
                      </span>
                    </motion.button>
                  </div>
                );
              })}
            </div>

            {/* === MOBILE WINDING STAGE STRIP (<md screens) === */}
            <div className="relative overflow-hidden px-4 py-5 md:hidden">
              <OverworldBackdropSVG />
              <ol className="relative z-10 flex items-center justify-between gap-2 overflow-x-auto pb-1">
                {missions.map((m, idx) => {
                  const node = STAGE_NODES[idx];
                  const Icon = node.Icon;
                  const status = progress[m.id]?.status ?? "locked";
                  const isCompleted = status === "completed";
                  const isCurrent = !allCompleted && currentMission.id === m.id;
                  const isLocked = status === "locked";
                  const isSelected = selectedMission.id === m.id;
                  return (
                    <li key={m.id} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedMissionId(m.id)}
                        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 transition-all ${
                          isSelected
                            ? "border-[#FFE58F] bg-[#141838]/90"
                            : "border-white/10 bg-[#141838]/60"
                        }`}
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${
                            isCompleted
                              ? "border-[#A7F3D0] bg-emerald-500 text-white"
                              : isCurrent
                                ? `border-[#FFE58F] bg-gradient-to-br ${node.gradient} text-white`
                                : "border-white/20 bg-[#1B214A] text-white/45"
                          }`}
                        >
                          {isCompleted ? (
                            <Check size={18} strokeWidth={3} />
                          ) : isLocked ? (
                            <Lock size={15} />
                          ) : (
                            <Icon size={18} />
                          )}
                        </span>
                        <span className="font-display text-[11px] font-black text-white">
                          0{m.order} · {conceptLabels[m.programmingConcept]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* === BOTTOM DOCKED ARCADE STAGE BRIEFING BAR === */}
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedMission.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="relative z-10 flex flex-col items-start justify-between gap-4 border-t border-white/15 bg-gradient-to-r from-[#1A204E] via-[#212862] to-[#171C44] px-5 py-4 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex items-start gap-4">
                  {/* Selected Stage Emblem */}
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-white/25 bg-gradient-to-br ${selectedTheme.gradient} text-white shadow-lg`}
                  >
                    <SelectedIcon size={26} aria-hidden="true" />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFE58F]">
                        Stage 0{selectedMission.order} · {selectedTheme.islandName}
                      </span>
                      <span className="rounded-full bg-primary/35 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#C4B5FD]">
                        {conceptLabels[selectedMission.programmingConcept]}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFC93C]/20 px-2.5 py-0.5 text-[11px] font-black text-[#FFE58F]">
                        <XpCoin size={12} /> +{selectedMission.xpReward} XP
                      </span>
                    </div>

                    <h2 className="mt-1 font-display text-xl font-black text-white sm:text-2xl">
                      {selectedMission.title}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-white/75 sm:text-sm">
                      {selectedMission.objective}
                    </p>
                  </div>
                </div>

                {/* Right Launch CTA */}
                <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 sm:w-auto sm:justify-end">
                  {selectedLocked ? (
                    <span className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-xs font-extrabold text-white/70 sm:w-auto">
                      <Lock size={14} aria-hidden="true" />
                      Clear Stage 0{selectedMission.order - 1} to Unlock
                    </span>
                  ) : selectedCompleted ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/20 px-4 py-3 text-xs font-black text-emerald-300">
                        <Check size={14} strokeWidth={3} aria-hidden="true" />
                        Stage Cleared
                      </span>
                      <Link
                        href="/connect"
                        className="btn-adventure px-5 py-3 text-xs font-black sm:text-sm"
                      >
                        <Play size={14} fill="currentColor" aria-hidden="true" />
                        Play on Go
                      </Link>
                    </>
                  ) : (
                    <Link
                      href="/connect"
                      className="btn-adventure w-full px-7 py-3.5 text-sm font-black shadow-[0_10px_28px_rgba(244,113,28,0.45)] sm:w-auto"
                    >
                      <Play size={16} fill="currentColor" aria-hidden="true" />
                      Launch Stage 0{selectedMission.order} on Go
                    </Link>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.section>
        ) : (
          /* ===== COMING SOON WORLD PREVIEW INSIDE THE SAME CONSOLE VIEWPORT ===== */
          <motion.section
            key={activeWorld.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            aria-label={`${activeWorld.title} preview`}
            className="relative overflow-hidden rounded-[2rem] border-2 border-adventure-navy/20 bg-[#141838] text-white shadow-[0_22px_54px_rgba(20,24,56,0.28)]"
          >
            <div className="relative h-[400px] w-full overflow-hidden">
              <GameArt
                thumbnail={activeWorld.thumbnail}
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121636] via-[#121636]/55 to-[#121636]/20" />

              <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFC93C]/45 bg-[#141838]/85 px-4 py-1.5 text-xs font-black uppercase tracking-widest text-[#FFE58F] backdrop-blur">
                    <Sparkles size={13} aria-hidden="true" />
                    Upcoming World · In Development
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveWorldId("wau-adventure")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-[#141838]/80 px-4 py-1.5 text-xs font-extrabold text-white backdrop-blur transition-colors hover:bg-white/20"
                  >
                    <ArrowLeft size={13} aria-hidden="true" />
                    Back to Wau Adventure
                  </button>
                </div>

                <div className="max-w-xl space-y-3">
                  <h1 className="font-display text-3xl font-black text-white sm:text-5xl">
                    {activeWorld.title}
                  </h1>
                  <p className="text-base font-bold text-[#FFE58F]">
                    {activeWorld.tagline}
                  </p>
                  <p className="text-sm font-medium leading-relaxed text-white/80">
                    {activeWorld.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activeWorld.concepts.map((c) => (
                      <span
                        key={c}
                        className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-extrabold text-[#C4B5FD] backdrop-blur"
                      >
                        {conceptLabels[c] ?? c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
