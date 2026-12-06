"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Code2,
  Coins,
  Compass,
  Layers,
  Lock,
  Navigation,
  Play,
  Puzzle,
  Repeat,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { conceptLabels, difficultyLabels, games, missions } from "@/lib/game-data";
import { GameArt, StudentAvatar, XpCoin } from "@/components/artwork";

// ---------------------------------------------------------------------------
// MISSIONS HUB (/home) — Modern Game Quest Hub showing all key info at a glance:
//   Top:   Featured Wau Adventure + Active Mission Launch Card (split hero)
//   Left:  All 5 Missions as rich horizontal quest rows (title, concept,
//          difficulty, objective, XP, status, and instant Play CTA)
//   Right: Tight Coder Rank & Power Cards tracker + Upcoming Malaysian Worlds
// ---------------------------------------------------------------------------

const CONCEPT_STYLES = [
  { color: "#236B93", soft: "bg-[#236B93]/12 text-[#1A5678]", Icon: Navigation },
  { color: "#6450D2", soft: "bg-[#6450D2]/12 text-[#4E3AB8]", Icon: Coins },
  { color: "#C85A25", soft: "bg-[#C85A25]/12 text-[#A64618]", Icon: Zap },
  { color: "#198563", soft: "bg-[#198563]/12 text-[#126B4F]", Icon: Repeat },
  { color: "#AB488A", soft: "bg-[#AB488A]/12 text-[#8C346E]", Icon: Shield },
];

export default function PlayPage() {
  const { student, progress, levelInfo, unlockedAchievements } = useProgress();

  const wau = games.find((g) => g.id === "wau-adventure")!;
  const done = wau.missionIds.filter(
    (id) => progress[id]?.status === "completed"
  ).length;
  const allCompleted = done >= missions.length;
  const missionPercent = Math.round((done / missions.length) * 100);

  const current =
    missions.find((m) => progress[m.id]?.status === "in-progress") ??
    missions.find((m) => progress[m.id]?.status === "available") ??
    missions.slice(-1)[0];

  const upcoming = games.filter((g) => g.availability !== "available");

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8">
      {/* ===== 1. TOP HERO: ILMUPLAY STUDIO DEBUGGING HUB + ACTIVE MODULE ===== */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        aria-label="ILMUplay Studio debugging workspace"
        className="grid overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-[#161B3E] text-white shadow-[var(--shadow-game)] lg:grid-cols-[1.15fr_1fr]"
      >
        {/* Left: Platform Identity — ILMUplay Studio */}
        <div className="relative flex flex-col justify-between gap-4 overflow-hidden bg-gradient-to-br from-[#1B2252] via-[#171C42] to-[#111532] p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#6D4AFF]/25 blur-3xl"
          />
          <div className="relative flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-turquoise/40 bg-turquoise/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-turquoise">
              <Zap size={12} fill="currentColor" aria-hidden="true" />
              Interactive Debugging Platform
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-extrabold text-white/90">
              <Puzzle size={12} className="text-[#7DD3FC]" aria-hidden="true" />
              Blocks
              <span className="text-white/35">·</span>
              <Code2 size={12} className="text-[#FFC93C]" aria-hidden="true" />
              JS
            </span>
          </div>

          <div className="relative">
            <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
              ILMUplay <span className="text-[#FFC93C]">Studio</span>
            </h1>
            <p className="mt-1.5 max-w-md text-xs font-semibold leading-relaxed text-white/75 sm:text-sm">
              Pair your console, inspect live game bugs, and fix broken rules
              step by step with visual Block Coding, JavaScript, and ILMU Mentor.
            </p>
          </div>

          <div className="relative flex flex-wrap items-center gap-2 text-[11px] font-extrabold text-white/75">
            {["Operators", "Variables", "Conditions", "Loops", "Functions"].map((tag) => (
              <span key={tag} className="rounded-lg border border-white/10 bg-white/8 px-2.5 py-1">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Active Debugging Challenge & Launch CTA */}
        <div className="flex flex-col justify-center gap-4 border-t border-white/10 bg-gradient-to-br from-[#202759] via-[#1B214D] to-[#15193B] p-5 sm:p-6 lg:border-l lg:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tangerine/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#FFB86B]">
              <Sparkles size={12} aria-hidden="true" />
              {allCompleted ? "Module 01 Cleared!" : `Active Module · Mission 0${current.order}`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFC93C]/15 px-2.5 py-1 text-xs font-black text-[#FFE58F]">
              <XpCoin size={13} /> +{current.xpReward} XP
            </span>
          </div>

          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-turquoise">
              {wau.title}
            </p>
            <h2 className="mt-0.5 font-display text-xl font-black text-white sm:text-2xl">
              {allCompleted ? "All 5 Bugs Repaired!" : current.title}
            </h2>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-white/75 sm:text-sm">
              {allCompleted
                ? "Every rule in Module 1 is working on your console. Replay or explore upcoming debugging worlds!"
                : current.objective}
            </p>
          </div>

          {/* Concept + Difficulty Chips */}
          {!allCompleted && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
              <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[#C4B5FD]">
                Concept: {conceptLabels[current.programmingConcept]}
              </span>
              <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-turquoise">
                {difficultyLabels[current.difficulty]}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <Link
              href="/connect"
              className="btn-adventure flex-1 px-5 py-3 text-sm font-black shadow-lg sm:flex-none"
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              {allCompleted ? "Play or Redo on Go" : "Play on Go"}
            </Link>
            <Link
              href="/games"
              className="inline-flex items-center gap-1 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-extrabold text-white transition-colors hover:bg-white/20"
            >
              All Games
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </motion.section>

      {/* ===== 2. MAIN BENTO GRID: ALL 5 MISSIONS (LEFT) + PROGRESS & WORLDS (RIGHT) ===== */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_0.95fr]">
        {/* === LEFT: ALL 5 MISSIONS ROADMAP LIST (All Required Info Visible) === */}
        <section
          aria-label="Wau Adventure missions"
          className="rounded-[2rem] border-2 border-navy/10 bg-white p-5 shadow-[0_12px_30px_rgba(27,36,64,0.06)] sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-black text-navy sm:text-2xl">
                Debugging Missions
              </h2>
              <p className="text-xs font-semibold text-navy/55">
                Module 1 · Wau Adventure — 5 core debugging bugs in Block Coding or JavaScript.
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-full bg-cream-paper px-3.5 py-1.5">
              <div className="h-2.5 w-20 overflow-hidden rounded-full bg-navy/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2BBFA3] to-[#2D6BFF] transition-all duration-500"
                  style={{ width: `${Math.max(missionPercent, 6)}%` }}
                />
              </div>
              <span className="font-display text-xs font-black text-navy">
                {done}/{missions.length}
              </span>
            </div>
          </div>

          <ol className="space-y-3">
            {missions.map((m, idx) => {
              const status = progress[m.id]?.status ?? "locked";
              const isCompleted = status === "completed";
              const isCurrent = !allCompleted && current.id === m.id;
              const isLocked = status === "locked";
              const style = CONCEPT_STYLES[idx] ?? CONCEPT_STYLES[0];
              const ConceptIcon = style.Icon;

              return (
                <motion.li
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`relative flex flex-col gap-3 overflow-hidden rounded-2xl border-2 p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                    isCurrent
                      ? "border-tangerine bg-gradient-to-r from-[#FFF7EE] via-white to-white shadow-[0_8px_22px_rgba(244,113,28,0.16)]"
                      : isCompleted
                        ? "border-emerald-200 bg-emerald-50/45"
                        : "border-navy/10 bg-cream-paper/45"
                  }`}
                >
                  {/* Colored left edge accent bar */}
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: isCompleted
                        ? "#10B981"
                        : isLocked
                          ? "#CBD5E1"
                          : style.color,
                    }}
                    className="absolute inset-y-0 left-0 w-1.5"
                  />

                  <div className="flex items-start gap-3.5 pl-1.5">
                    {/* Mission Number / Status Icon */}
                    <div
                      style={
                        isCurrent
                          ? { backgroundColor: style.color }
                          : undefined
                      }
                      className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-black shadow-xs ${
                        isCompleted
                          ? "bg-emerald-500 text-white"
                          : isCurrent
                            ? "text-white shadow-md"
                            : "bg-navy/10 text-navy/45"
                      }`}
                    >
                      {isCompleted ? (
                        <Check size={20} strokeWidth={3} aria-hidden="true" />
                      ) : isLocked ? (
                        <Lock size={16} aria-hidden="true" />
                      ) : (
                        <ConceptIcon size={20} aria-hidden="true" />
                      )}
                    </div>

                    {/* All Mission Info: Number, Title, Concept, Difficulty, Objective */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-navy/45">
                          0{m.order}
                        </span>
                        <h3
                          className={`font-display text-base font-black ${
                            isLocked ? "text-navy/55" : "text-navy"
                          }`}
                        >
                          {m.title}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                            isLocked ? "bg-navy/5 text-navy/45" : style.soft
                          }`}
                        >
                          {conceptLabels[m.programmingConcept]}
                        </span>
                        <span className="rounded-full bg-navy/5 px-2 py-0.5 text-[10px] font-bold text-navy/50">
                          {difficultyLabels[m.difficulty]}
                        </span>
                      </div>

                      <p
                        className={`mt-1 text-xs font-semibold leading-snug ${
                          isLocked ? "text-navy/45" : "text-navy/70"
                        }`}
                      >
                        {m.objective}
                      </p>
                    </div>
                  </div>

                  {/* Right Side: XP Reward + Action / Status */}
                  <div className="flex shrink-0 items-center justify-between gap-2.5 pl-14 sm:flex-col sm:items-end sm:pl-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-soft px-2.5 py-0.5 text-[11px] font-black text-tangerine-deep">
                      <XpCoin size={12} /> +{m.xpReward} XP
                    </span>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800">
                        <Check size={13} strokeWidth={3} aria-hidden="true" />
                        Done
                      </span>
                    ) : isCurrent ? (
                      <Link
                        href="/connect"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-tangerine px-3.5 py-2 text-xs font-black text-white shadow-[0_4px_12px_rgba(244,113,28,0.35)] transition-transform hover:scale-[1.03]"
                      >
                        <Play size={12} fill="currentColor" aria-hidden="true" />
                        Play Now
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-navy/5 px-3 py-1.5 text-[11px] font-bold text-navy/45">
                        <Lock size={11} aria-hidden="true" />
                        Locked
                      </span>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </section>

        {/* === RIGHT RAIL: TIGHT CODER PROGRESS + UPCOMING WORLDS (ZERO DEAD SPACE) === */}
        <div className="space-y-5">
          {/* Compact Coder Progress & Power Card Tracker */}
          <section
            aria-label="Your coding progress"
            className="rounded-[2rem] border-2 border-navy/10 bg-[#181D43] p-5 text-white shadow-[0_14px_32px_rgba(24,29,67,0.18)]"
          >
            <div className="flex items-center gap-3.5">
              <Link
                href="/settings"
                title="Edit profile & avatar"
                className="shrink-0 rounded-full bg-gradient-to-br from-[#FFC93C] via-[#F4711C] to-[#6D4AFF] p-0.5 transition-transform hover:scale-105"
              >
                <span className="block rounded-full bg-[#181D43] p-0.5">
                  <StudentAvatar avatar={student.avatar} size={54} ring={false} />
                </span>
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-turquoise">
                  {levelInfo.current}
                </p>
                <h2 className="truncate font-display text-lg font-black text-white">
                  {student.name}
                </h2>
                <p className="text-[11px] font-semibold text-white/60">
                  {levelInfo.next
                    ? `${levelInfo.percent}% to ${levelInfo.next}`
                    : "Max rank reached!"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#FFC93C]/15 px-2.5 py-1.5 font-display text-sm font-black text-[#FFE58F]">
                <XpCoin size={14} /> {student.xp}
              </span>
            </div>

            {/* Tight XP Bar */}
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFC93C] via-[#FFA43B] to-[#F4711C] transition-all duration-500"
                style={{ width: `${Math.max(levelInfo.percent, 8)}%` }}
              />
            </div>

            {/* 3 Crisp Mini Stats Row */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/10 bg-white/8 px-2.5 py-2.5 text-center">
                <Target size={14} className="mx-auto text-[#FFB86B]" aria-hidden="true" />
                <p className="mt-1 font-display text-base font-black text-white">
                  {done}/{missions.length}
                </p>
                <p className="text-[10px] font-bold text-white/55">Missions</p>
              </div>
              <Link
                href="/my-stuff"
                className="rounded-xl border border-white/10 bg-white/8 px-2.5 py-2.5 text-center transition-colors hover:bg-white/15"
              >
                <Layers size={14} className="mx-auto text-[#C4B5FD]" aria-hidden="true" />
                <p className="mt-1 font-display text-base font-black text-[#C4B5FD]">
                  {done}/5
                </p>
                <p className="text-[10px] font-bold text-white/55">Cards</p>
              </Link>
              <Link
                href="/my-stuff"
                className="rounded-xl border border-white/10 bg-white/8 px-2.5 py-2.5 text-center transition-colors hover:bg-white/15"
              >
                <Trophy size={14} className="mx-auto text-turquoise" aria-hidden="true" />
                <p className="mt-1 font-display text-base font-black text-turquoise">
                  {unlockedAchievements.length}
                </p>
                <p className="text-[10px] font-bold text-white/55">Trophies</p>
              </Link>
            </div>

            <Link
              href="/my-stuff"
              className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-extrabold text-white transition-colors hover:bg-white/20"
            >
              Open My Power Cards &amp; Trophies
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </section>

          {/* Upcoming Malaysian Worlds */}
          <section
            aria-label="Upcoming worlds"
            className="rounded-[2rem] border-2 border-navy/10 bg-white p-5 shadow-[0_12px_30px_rgba(27,36,64,0.06)]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-black text-navy">
                <Compass size={16} className="text-primary" aria-hidden="true" />
                Coming Soon Worlds
              </h2>
              <Link
                href="/games"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
              >
                All <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-3">
              {upcoming.map((world) => (
                <div
                  key={world.id}
                  aria-disabled="true"
                  className="flex items-center gap-3 overflow-hidden rounded-2xl border border-navy/10 bg-cream-paper/65 p-2.5"
                >
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                    <GameArt
                      thumbnail={world.thumbnail}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3 className="truncate font-display text-sm font-black text-navy">
                        {world.title}
                      </h3>
                      <span className="shrink-0 rounded-full bg-tangerine/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-tangerine-deep">
                        Soon
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-navy/60">
                      {world.tagline}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {world.concepts.map((c) => (
                        <span
                          key={c}
                          className="rounded-full bg-lavender-light px-2 py-0.5 text-[9px] font-extrabold text-primary"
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
      </div>
    </div>
  );
}
