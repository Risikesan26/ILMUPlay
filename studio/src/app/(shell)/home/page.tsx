"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Code2,
  Coins,
  Lock,
  Navigation,
  Play,
  Puzzle,
  Repeat,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { useLearning } from "@/lib/learning-analytics";
import { conceptLabels, games, missions } from "@/lib/game-data";
import { MISSION_GUIDES, normalizeMissionKey } from "@/lib/mission-guide";
import { CONCEPT_CARDS } from "@/components/concept-power-cards";
import { GameArt, XpCoin } from "@/components/artwork";
import { MentorAvatar } from "@/components/mentor-avatar";
import type { ProgrammingConcept } from "@/lib/types";

// ---------------------------------------------------------------------------
// STUDIO DASHBOARD (/home) — Warm Cream Paper Canvas matching all Studio pages
//   1. Clean module bar (Wau Adventure · progress · Blocks/JS toggle)
//   2. Elevated white Hero Card with bright WauHeroArt panorama + crisp
//      midnight-navy Bug Blueprint & live Mentor dock
//   3. Single unified 5-row Mission Track (never truncated, zero duplication)
//   4. Bright Malaysian "More Worlds" card pair matching /games
// ---------------------------------------------------------------------------

const CONCEPT_STYLES: Record<
  ProgrammingConcept,
  {
    color: string;
    soft: string;
    Icon: typeof Navigation;
    trigger: string;
    fnSig: string;
  }
> = {
  operators: {
    color: "#236B93",
    soft: "bg-[#236B93]/12 text-[#1A5678]",
    Icon: Navigation,
    trigger: "when UP button pressed",
    fnSig: "function applyVerticalMove(up, down, speed)",
  },
  variables: {
    color: "#6450D2",
    soft: "bg-[#6450D2]/12 text-[#4E3AB8]",
    Icon: Coins,
    trigger: "when coin collected",
    fnSig: "function onCoinCollected(score)",
  },
  conditions: {
    color: "#C85A25",
    soft: "bg-[#C85A25]/12 text-[#A64618]",
    Icon: Zap,
    trigger: "when checking obstacle hit",
    fnSig: "function shouldLoseLife(isColliding, shielded)",
  },
  loops: {
    color: "#198563",
    soft: "bg-[#198563]/12 text-[#126B4F]",
    Icon: Repeat,
    trigger: "when opening wave starts",
    fnSig: "function spawnWaveObstacles()",
  },
  functions: {
    color: "#AB488A",
    soft: "bg-[#AB488A]/12 text-[#8C346E]",
    Icon: Shield,
    trigger: "when shield blocks hit",
    fnSig: "function canBlockDamage(shieldActive)",
  },
};

function splitTemplate(template: string): [string, string] {
  const parts = template.split("{value}");
  return [parts[0] ?? template, parts[1] ?? ""];
}

export default function PlayPage() {
  const { progress, settings, updateSettings } = useProgress();
  const learning = useLearning();

  const wau = games.find((g) => g.id === "wau-adventure")!;
  const done = wau.missionIds.filter(
    (id) => progress[id]?.status === "completed"
  ).length;
  const allCompleted = done >= missions.length;
  const percent = Math.round((done / missions.length) * 100);

  const current =
    missions.find((m) => progress[m.id]?.status === "in-progress") ??
    missions.find((m) => progress[m.id]?.status === "available") ??
    missions.slice(-1)[0];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const inspected = missions.find((m) => m.id === selectedId) ?? current;
  const inspectedStatus = progress[inspected.id]?.status ?? "locked";
  const inspectedSolved = inspectedStatus === "completed";
  const inspectedLocked = inspectedStatus === "locked";

  const guideKey = normalizeMissionKey(inspected.id) ?? "m1";
  const guide = MISSION_GUIDES[guideKey];
  const target = guide.targets[0];
  const style = CONCEPT_STYLES[inspected.programmingConcept];
  const editorMode = settings.preferredEditor;

  const previewVal = inspectedSolved
    ? target.validValues[0]
    : target.buggyValue;
  const previewDisplay = target.valueLabels?.[previewVal] ?? previewVal;
  const [blockPrefix, blockSuffix] = splitTemplate(target.blockTemplate);
  const [jsPrefix, jsSuffix] = splitTemplate(
    target.jsTemplate.replace(/\s*\(inside .*\)$/, "")
  );

  const mentorLine = inspectedSolved
    ? `${guide.conceptLabel} unlocked and verified!`
    : inspectedLocked
      ? `Solve Mission 0${inspected.order - 1} first to unlock this bug.`
      : target.nudgeForValue(target.buggyValue);

  const upcoming = games.filter((g) => g.availability !== "available");

  return (
    <div className="space-y-7 pb-8">
      {/* ===================================================================
          1. CLEAN WORKSPACE HEADER BAR (Directly on warm cream canvas)
         =================================================================== */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-tangerine-deep">
            Module 01 · Active World
          </p>
          <h1 className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            {wau.title}
          </h1>
        </div>

        <div className="flex items-center gap-3.5">
          {/* Module progress pill */}
          <div className="hidden items-center gap-2.5 rounded-full border border-navy/10 bg-white px-3.5 py-2 shadow-2xs sm:flex">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-navy/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-turquoise to-tangerine transition-all duration-500"
                style={{ width: `${Math.max(percent, 6)}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-navy/70">
              {done}/{missions.length}
            </span>
          </div>

          {/* Blocks / JS Editor Switcher */}
          <div
            role="group"
            aria-label="Preferred editor mode"
            className="inline-flex items-center rounded-xl border border-navy/10 bg-white p-1 shadow-2xs"
          >
            <button
              type="button"
              onClick={() => updateSettings({ preferredEditor: "blocks" })}
              aria-pressed={editorMode === "blocks"}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                editorMode === "blocks"
                  ? "bg-adventure-navy text-white shadow-xs"
                  : "text-navy/55 hover:text-navy"
              }`}
            >
              <Puzzle size={13} aria-hidden="true" />
              Blocks
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ preferredEditor: "text" })}
              aria-pressed={editorMode === "text"}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                editorMode === "text"
                  ? "bg-adventure-navy text-white shadow-xs"
                  : "text-navy/55 hover:text-navy"
              }`}
            >
              <Code2 size={13} aria-hidden="true" />
              JS
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================
          2. FEATURED MISSION HERO CARD (Unified White Card + Inset Blueprint)
         =================================================================== */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        aria-label="Active debugging mission"
        className="rounded-[2rem] border border-navy/10 bg-white p-6 shadow-[0_14px_38px_rgba(27,36,64,0.08)] sm:p-8"
      >
        <div className="grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* LEFT: Balanced Mission Briefing (no stretched dead whitespace) */}
          <div className="space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-cream-paper px-3 py-1 font-mono text-[11px] font-bold text-navy/70">
                Mission 0{inspected.order}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${style.soft}`}
              >
                {conceptLabels[inspected.programmingConcept]}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-soft px-2.5 py-1 text-[11px] font-extrabold text-tangerine-deep">
                <XpCoin size={12} /> +{inspected.xpReward} XP
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={inspected.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-navy sm:text-[2.15rem]">
                  {inspected.title}
                </h2>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-navy/65">
                  {guide.bugSummary}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/connect"
                className="btn-adventure group px-6 py-3.5 text-sm font-black"
              >
                <Play size={15} fill="currentColor" aria-hidden="true" />
                Play on Go
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/games/wau-adventure"
                className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-navy/10 bg-cream-paper/60 px-4 py-3 text-xs font-extrabold text-navy/75 transition-colors hover:border-navy/25 hover:bg-cream-paper hover:text-navy"
              >
                Mission Map
              </Link>
            </div>
          </div>

          {/* RIGHT: Inset Adventure-Navy Bug Blueprint Console + Mentor Dock */}
          <div className="lg:col-span-6">
            <div
              className="overflow-hidden rounded-[1.5rem] border border-adventure-navy/15 bg-adventure-navy text-white shadow-[0_14px_32px_rgba(27,36,64,0.16)]"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            >
              {/* Crisp Console Header Bar */}
              <div className="flex items-center justify-between border-b border-white/10 bg-adventure-navy-deep/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-white/20" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-semibold text-white/65">
                    {editorMode === "blocks"
                      ? `${guideKey}.blocks`
                      : `${guideKey}.js`}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                    inspectedSolved
                      ? "bg-emerald-500/20 text-emerald-300"
                      : inspectedLocked
                        ? "bg-white/10 text-white/60"
                        : "bg-tangerine/20 text-[#FFC93C]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      inspectedSolved
                        ? "bg-emerald-400"
                        : inspectedLocked
                          ? "bg-white/40"
                          : "bg-tangerine animate-pulse"
                    }`}
                  />
                  {inspectedSolved
                    ? "Patched"
                    : inspectedLocked
                      ? "Locked"
                      : "Live Bug"}
                </span>
              </div>

              {/* Live Block / JS Blueprint Stage */}
              <div className="min-h-[122px] p-5">
                <AnimatePresence mode="wait">
                  {editorMode === "blocks" ? (
                    <motion.div
                      key={`blocks-${inspected.id}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-2.5"
                    >
                      <div
                        className="inline-flex items-center gap-1.5 rounded-t-xl rounded-br-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
                        style={{ backgroundColor: style.color }}
                      >
                        <style.Icon
                          size={12}
                          className="text-[#FFE58F]"
                          aria-hidden="true"
                        />
                        {target.parentLabel ?? style.trigger}
                      </div>

                      <div className="pl-4">
                        <div
                          className={`inline-flex flex-wrap items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold text-white ${
                            inspectedSolved
                              ? "border-emerald-400/50 bg-emerald-500/15"
                              : "border-[#FFC93C]/55 bg-adventure-navy-deep/80"
                          }`}
                        >
                          <span>{blockPrefix.trim()}</span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-xs font-extrabold ${
                              inspectedSolved
                                ? "bg-emerald-400 text-[#09291E]"
                                : "bg-[#FFC93C] text-adventure-navy"
                            }`}
                          >
                            {previewDisplay}
                          </span>
                          {blockSuffix.trim() && <span>{blockSuffix.trim()}</span>}
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`js-${inspected.id}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-1.5 rounded-xl border border-white/[0.08] bg-adventure-navy-deep/90 p-3.5 font-mono text-xs"
                    >
                      <div className="flex gap-3 text-white/35">
                        <span className="select-none text-white/20">01</span>
                        <span className="truncate">{style.fnSig} {"{"}</span>
                      </div>
                      <div className="-mx-1.5 flex gap-3 rounded-lg bg-white/[0.06] px-1.5 py-1 text-white/95">
                        <span className="select-none text-white/30">02</span>
                        <span className="flex flex-wrap items-center gap-1 pl-2">
                          <span>{jsPrefix}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-bold ${
                              inspectedSolved
                                ? "bg-emerald-400/20 text-emerald-300"
                                : "bg-[#FFC93C]/20 text-[#FFE58F]"
                            }`}
                          >
                            {previewVal}
                          </span>
                          <span>{jsSuffix}</span>
                        </span>
                      </div>
                      <div className="flex gap-3 text-white/35">
                        <span className="select-none text-white/20">03</span>
                        <span>{"}"}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Clean Mentor Hint Footer */}
              <div className="flex items-center gap-3 border-t border-white/10 bg-adventure-navy-deep/75 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10">
                  {mounted && (
                    <MentorAvatar
                      emotion={
                        inspectedSolved
                          ? "celebrate"
                          : inspectedLocked
                            ? "thinking"
                            : "encouraging"
                      }
                      gesture={
                        inspectedSolved
                          ? "cheer"
                          : inspectedLocked
                            ? "think"
                            : "pointing"
                      }
                      size={36}
                    />
                  )}
                </div>
                <p className="min-w-0 flex-1 text-xs font-medium leading-snug text-white/80">
                  <span className="mr-1.5 font-bold text-turquoise">
                    ILMU Mentor
                  </span>
                  {mentorLine}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ===================================================================
          3. SINGLE UNIFIED 5-ROW MISSION TRACK (Elevated White Surface)
         =================================================================== */}
      <section aria-label="Wau Adventure missions">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-navy">
            Missions
          </h2>
          <Link
            href="/my-stuff"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-tangerine-deep transition-colors hover:text-tangerine"
          >
            <Sparkles size={13} aria-hidden="true" />
            Power Cards Vault
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-[1.75rem] border border-navy/10 bg-white shadow-[var(--shadow-soft)] divide-y divide-navy/6">
          {missions.map((m) => {
            const status = progress[m.id]?.status ?? "locked";
            const isSolved = status === "completed";
            const isCurrent = !allCompleted && current.id === m.id;
            const isLocked = status === "locked";
            const isSelected = inspected.id === m.id;
            const mStyle = CONCEPT_STYLES[m.programmingConcept];
            const card = CONCEPT_CARDS.find((c) => c.missionId === m.id)!;
            const ml = learning.mission(m.id);

            return (
              <div
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(m.id);
                  }
                }}
                aria-current={isSelected ? "true" : undefined}
                className={`group relative flex cursor-pointer items-center justify-between gap-4 px-5 py-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-tangerine ${
                  isSelected
                    ? "bg-[#FFF7EE]"
                    : "hover:bg-cream-paper/45"
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="studio-row-accent"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-tangerine"
                  />
                )}

                {/* Left: Status Badge + Full Title + Concept & Card */}
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    style={
                      isCurrent
                        ? { backgroundColor: mStyle.color }
                        : undefined
                    }
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold ${
                      isSolved
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                          ? "text-white shadow-sm"
                          : "bg-cream-paper text-navy/45"
                    }`}
                  >
                    {isSolved ? (
                      <Check size={16} strokeWidth={3} aria-hidden="true" />
                    ) : isLocked ? (
                      <Lock size={14} aria-hidden="true" />
                    ) : (
                      `0${m.order}`
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`font-display text-sm font-extrabold sm:text-base ${
                          isLocked && !isSelected
                            ? "text-navy/50"
                            : "text-navy"
                        }`}
                      >
                        {m.title}
                      </h3>
                      {isCurrent && (
                        <span className="rounded-full bg-tangerine/15 px-2 py-0.5 text-[10px] font-black text-tangerine-deep">
                          Up Next
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-navy/50">
                      <span>{conceptLabels[m.programmingConcept]}</span>
                      <span className="text-navy/20">·</span>
                      <span className="text-navy/40">{card.cardTitle}</span>
                    </p>
                  </div>
                </div>

                {/* Right: 3-Stage Mastery Dots + XP + Action */}
                <div className="flex shrink-0 items-center gap-5">
                  <div
                    className="hidden items-center gap-1 md:flex"
                    title="Learn · Fix · Master"
                  >
                    <span
                      className={`h-1.5 w-4 rounded-full ${
                        ml.understand.conceptCheckPassed || isSolved
                          ? "bg-electric"
                          : "bg-navy/10"
                      }`}
                    />
                    <span
                      className={`h-1.5 w-4 rounded-full ${
                        ml.apply.fixed || isSolved
                          ? "bg-turquoise"
                          : "bg-navy/10"
                      }`}
                    />
                    <span
                      className={`h-1.5 w-4 rounded-full ${
                        ml.master.challengePassed
                          ? "bg-sunshine"
                          : "bg-navy/10"
                      }`}
                    />
                  </div>

                  <span className="hidden font-mono text-xs font-bold text-navy/45 sm:inline">
                    +{m.xpReward} XP
                  </span>

                  {isCurrent ? (
                    <Link
                      href="/connect"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-tangerine px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_4px_12px_rgba(244,113,28,0.3)] transition-transform hover:scale-[1.03]"
                    >
                      Play
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  ) : isSolved ? (
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                      Solved
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-navy/30">
                      Locked
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================
          4. VIBRANT MALAYSIAN "MORE WORLDS" PAIR (Matches /games)
         =================================================================== */}
      <section aria-label="Upcoming game worlds">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-navy">
            More Worlds
          </h2>
          <Link
            href="/games"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-navy/55 transition-colors hover:text-navy"
          >
            All Worlds
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {upcoming.map((world) => (
            <div
              key={world.id}
              aria-disabled="true"
              className="group flex items-center gap-4 overflow-hidden rounded-[1.5rem] border border-navy/10 bg-white p-3 shadow-[var(--shadow-soft)]"
            >
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-2xl">
                <GameArt
                  thumbnail={world.thumbnail}
                  preserveAspectRatio="xMidYMid slice"
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1 pr-2">
                <span className="inline-block rounded-full bg-cream-paper px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-tangerine-deep">
                  Coming Soon
                </span>
                <h3 className="mt-1 truncate font-display text-base font-extrabold text-navy">
                  {world.title}
                </h3>
                <p className="mt-0.5 truncate text-xs font-medium text-navy/55">
                  {world.tagline}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
