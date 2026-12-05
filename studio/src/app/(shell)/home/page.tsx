"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Code2,
  Compass,
  Lock,
  Play,
  Puzzle,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { conceptLabels, games, missions } from "@/lib/game-data";
import { GameArt, WauHeroArt, XpCoin } from "@/components/artwork";

// ---------------------------------------------------------------------------
// MISSIONS HUB (/home) — Simple, fun, game-menu layout for ages 9–15.
// No redundant profile boxes or dead whitespace:
//   1. Full-bleed Wau Adventure Hero Stage
//   2. Colorful 5-Quest Adventure Trail (matching Concept Power Card colors)
//   3. Compact "Coming Soon" Worlds teaser strip
// ---------------------------------------------------------------------------

const MISSION_THEMES = [
  { badge: "bg-[#236B93]/15 text-[#1B5778]", ring: "from-[#38BDF8] to-[#236B93]", emoji: "🪁" },
  { badge: "bg-[#6450D2]/15 text-[#513DB8]", ring: "from-[#A78BFA] to-[#6450D2]", emoji: "🪙" },
  { badge: "bg-[#C85A25]/15 text-[#A54517]", ring: "from-[#FB923C] to-[#C85A25]", emoji: "⚡" },
  { badge: "bg-[#198563]/15 text-[#126B4F]", ring: "from-[#2DD4BF] to-[#198563]", emoji: "🌪️" },
  { badge: "bg-[#AB488A]/15 text-[#8D356F]", ring: "from-[#F472B6] to-[#AB488A]", emoji: "🛡️" },
];

export default function PlayPage() {
  const { progress } = useProgress();

  const wau = games.find((g) => g.id === "wau-adventure")!;
  const done = wau.missionIds.filter(
    (id) => progress[id]?.status === "completed"
  ).length;
  const allCompleted = done >= missions.length;

  const current =
    missions.find((m) => progress[m.id]?.status === "in-progress") ??
    missions.find((m) => progress[m.id]?.status === "available") ??
    missions.slice(-1)[0];

  const upcoming = games.filter((g) => g.availability !== "available");
  const missionPercent = Math.round((done / missions.length) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* ===== 1. FULL-BLEED WAU ADVENTURE HERO STAGE ===== */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        aria-label="Current adventure"
        className="group relative overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-[#161B3A] text-white shadow-[var(--shadow-game)]"
      >
        <div className="relative h-56 overflow-hidden sm:h-64">
          <WauHeroArt className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141838] via-[#141838]/45 to-[#141838]/20" />

          {/* Top Floating Badges */}
          <div className="absolute left-5 right-5 top-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFC93C]/40 bg-[#141838]/85 px-3.5 py-1 text-[11px] font-black uppercase tracking-wider text-[#FFE58F] backdrop-blur-md">
                <Zap size={12} fill="currentColor" aria-hidden="true" />
                Chapter 1 · Playable Now
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#141838]/75 px-3 py-1 text-[11px] font-extrabold text-white/90 backdrop-blur-md sm:inline-flex">
                <Puzzle size={12} className="text-[#7DD3FC]" aria-hidden="true" />
                Blocks
                <span className="text-white/35">·</span>
                <Code2 size={12} className="text-[#FFC93C]" aria-hidden="true" />
                JavaScript
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3.5 py-1 text-xs font-black text-emerald-200 backdrop-blur-md">
              <Trophy size={13} aria-hidden="true" />
              {done}/{missions.length} Fixed
            </span>
          </div>

          {/* Bottom Content Overlay — clean, punchy, zero wasted space */}
          <div className="absolute inset-x-5 bottom-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <h1 className="font-display text-3xl font-black tracking-tight text-white drop-shadow-sm sm:text-4xl">
                Wau Adventure
              </h1>
              <p className="mt-1 text-sm font-semibold text-white/85">
                {allCompleted ? (
                  "All 5 bugs squashed! Replay anytime or check out the next worlds below."
                ) : (
                  <>
                    Up Next:{" "}
                    <span className="font-extrabold text-[#FFE58F]">
                      Mission 0{current.order} · {current.title}
                    </span>{" "}
                    — {current.objective}
                  </>
                )}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Link
                href="/connect"
                className="btn-adventure px-6 py-3 text-sm font-black shadow-lg"
              >
                <Play size={16} fill="currentColor" aria-hidden="true" />
                {allCompleted ? "Play or Redo on Go" : "Play on Go"}
              </Link>
              <Link
                href="/games/wau-adventure"
                className="inline-flex items-center gap-1 rounded-2xl border border-white/25 bg-[#141838]/75 px-4 py-3 text-xs font-extrabold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                Info
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ===== 2. COLORFUL 5-QUEST ADVENTURE TRAIL ===== */}
      <section
        aria-label="Quest trail"
        className="rounded-[2rem] border-2 border-navy/10 bg-white p-5 shadow-[0_12px_30px_rgba(27,36,64,0.06)] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-tangerine/15 text-tangerine">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-black text-navy sm:text-2xl">
                5 Quests to Fix the Game
              </h2>
              <p className="text-xs font-semibold text-navy/55">
                Solve each mission in Block Coding or JavaScript to unlock its Power Card.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-full bg-cream-paper px-3.5 py-1.5">
            <div className="h-2.5 w-24 overflow-hidden rounded-full bg-navy/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2BBFA3] to-[#2D6BFF] transition-all duration-500"
                style={{ width: `${Math.max(missionPercent, 6)}%` }}
              />
            </div>
            <span className="font-display text-xs font-black text-navy">
              {missionPercent}%
            </span>
          </div>
        </div>

        {/* 5 Level Cards */}
        <ol className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {missions.map((m, idx) => {
            const status = progress[m.id]?.status ?? "locked";
            const isCurrent = !allCompleted && current.id === m.id;
            const isCompleted = status === "completed";
            const isLocked = status === "locked";
            const theme = MISSION_THEMES[idx] ?? MISSION_THEMES[0];

            return (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                whileHover={!isLocked ? { y: -4 } : undefined}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex flex-col justify-between gap-3 rounded-3xl border-2 p-4 transition-all ${
                  isCurrent
                    ? "border-tangerine bg-gradient-to-b from-[#FFF7EE] to-white shadow-[0_12px_26px_rgba(244,113,28,0.2)]"
                    : isCompleted
                      ? "border-emerald-300 bg-emerald-50/45"
                      : "border-navy/10 bg-cream-paper/50"
                }`}
              >
                {/* Top: Level Badge + XP */}
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl font-display text-sm font-black shadow-xs ${
                      isCompleted
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                          ? `bg-gradient-to-br ${theme.ring} text-white shadow-md`
                          : "bg-navy/10 text-navy/40"
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={19} strokeWidth={3} aria-hidden="true" />
                    ) : isLocked ? (
                      <Lock size={15} aria-hidden="true" />
                    ) : (
                      `0${m.order}`
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-soft px-2.5 py-1 text-[11px] font-extrabold text-tangerine-deep">
                    <XpCoin size={12} /> +{m.xpReward}
                  </span>
                </div>

                {/* Middle: Concept Tag + Title */}
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                      isLocked ? "bg-navy/5 text-navy/40" : theme.badge
                    }`}
                  >
                    <span aria-hidden="true">{theme.emoji}</span>
                    {conceptLabels[m.programmingConcept] ?? m.programmingConcept}
                  </span>
                  <h3
                    className={`mt-2 font-display text-base font-black leading-snug ${
                      isLocked ? "text-navy/45" : "text-navy"
                    }`}
                  >
                    {m.title}
                  </h3>
                </div>

                {/* Bottom Action / Status */}
                <div className="pt-1">
                  {isCompleted ? (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-100 py-2 text-xs font-black text-emerald-800">
                      <Check size={13} strokeWidth={3} aria-hidden="true" />
                      Fixed!
                    </span>
                  ) : isCurrent ? (
                    <Link
                      href="/connect"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-tangerine px-3 py-2.5 text-xs font-black text-white shadow-[0_4px_14px_rgba(244,113,28,0.35)] transition-transform hover:scale-[1.02]"
                    >
                      <Play size={12} fill="currentColor" aria-hidden="true" />
                      Start Quest
                    </Link>
                  ) : (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-navy/5 py-2 text-[11px] font-bold text-navy/40">
                      <Lock size={11} aria-hidden="true" />
                      Quest 0{m.order}
                    </span>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
      </section>

      {/* ===== 3. COMPACT UPCOMING WORLDS STRIP ===== */}
      <section aria-label="Upcoming worlds" className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="flex items-center gap-2 font-display text-base font-black text-navy sm:text-lg">
            <Compass size={17} className="text-primary" aria-hidden="true" />
            Coming Soon Worlds
          </h2>
          <Link
            href="/games"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
          >
            All Games <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {upcoming.map((world) => (
            <div
              key={world.id}
              aria-disabled="true"
              className="flex items-center gap-4 overflow-hidden rounded-3xl border-2 border-navy/10 bg-[#1B1F47] p-3 text-white shadow-sm"
            >
              <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl">
                <GameArt
                  thumbnail={world.thumbnail}
                  className="h-full w-full object-cover opacity-90"
                />
              </div>
              <div className="min-w-0 flex-1 pr-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-display text-base font-black text-white">
                    {world.title}
                  </h3>
                  <span className="shrink-0 rounded-full border border-[#FFC93C]/35 bg-[#FFC93C]/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFE58F]">
                    Soon
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-white/65">
                  {world.tagline}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {world.concepts.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]"
                    >
                      {conceptLabels[c] ?? c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
