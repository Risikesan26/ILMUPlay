"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Code2,
  Compass,
  Link2,
  Lock,
  Play,
  Puzzle,
  Settings,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { achievements, conceptLabels, games, missions } from "@/lib/game-data";
import {
  AVATAR_META,
  GameArt,
  StudentAvatar,
  WauHeroArt,
  XpCoin,
} from "@/components/artwork";
import { MentorAvatar } from "@/components/mentor-avatar";

// ---------------------------------------------------------------------------
// MISSIONS HUB (/home) — compact, lively adventure dashboard for ages 9–15.
// ---------------------------------------------------------------------------

export default function PlayPage() {
  const { student, progress, levelInfo, unlockedAchievements } = useProgress();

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
    <div className="mx-auto max-w-6xl space-y-7 pb-8">
      {/* ===== A. TOP COMMAND ROW: Featured World + Hero Pilot Card ===== */}
      <section
        aria-label="Current adventure and pilot profile"
        className="grid gap-5 lg:grid-cols-[1.35fr_0.95fr]"
      >
        {/* Featured World Spotlight */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-adventure-navy text-white shadow-[var(--shadow-game)]"
        >
          <div className="relative h-52 overflow-hidden sm:h-56">
            <WauHeroArt className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161B3A] via-[#161B3A]/40 to-transparent" />

            <div className="absolute left-5 right-5 top-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-adventure-navy/80 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-sunshine backdrop-blur-md">
                <Zap size={12} fill="currentColor" aria-hidden="true" />
                Chapter 1 · Playable Now
              </span>
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-extrabold text-emerald-300 backdrop-blur-md">
                {done}/{missions.length} Missions
              </span>
            </div>

            <div className="absolute bottom-3 left-5 right-5">
              <h1 className="font-display text-3xl font-black text-white sm:text-4xl">
                Wau Adventure
              </h1>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4 bg-[#161B3A] p-5 sm:p-6">
            <p className="text-sm font-semibold leading-relaxed text-white/75">
              {allCompleted
                ? "Every bug in Wau Adventure is squashed! Fly free on Go, explore upcoming worlds, or redo all 5 missions from Mission 1."
                : "Fly your wau bulan on ILMUplay Go, catch sneaky bugs in gameplay, and fix them with Block Coding or JavaScript in Studio."}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/connect"
                  className="btn-adventure px-6 py-3 text-sm font-extrabold"
                >
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                  {allCompleted ? "Play or Redo on Go" : "Connect Go & Play"}
                </Link>
                <Link
                  href="/games/wau-adventure"
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-extrabold text-white transition-colors hover:bg-white/20"
                >
                  Game Info
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              <span className="rounded-xl border border-sunshine/30 bg-sunshine/10 px-3 py-1.5 text-xs font-extrabold text-sunshine">
                {allCompleted ? "All Quests Complete!" : `Next: ${current.title}`}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Hero Pilot Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06 }}
          className="relative flex flex-col justify-between overflow-hidden rounded-[2rem] border-2 border-white/10 bg-gradient-to-br from-[#1B1F47] via-[#242A60] to-[#15183B] p-6 text-white shadow-[var(--shadow-game)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(80% 80% at 100% 0%, rgba(109,74,255,0.35) 0%, transparent 60%), radial-gradient(65% 65% at 0% 100%, rgba(43,191,163,0.28) 0%, transparent 60%)",
            }}
          />

          <div className="relative flex items-center gap-4">
            <Link
              href="/settings"
              title="Change avatar in Settings"
              className="group relative shrink-0"
            >
              <div className="rounded-full bg-gradient-to-br from-[#FFC93C] via-[#F4711C] to-[#6D4AFF] p-1 shadow-lg transition-transform group-hover:scale-105">
                <div className="rounded-full bg-[#1B1F47] p-0.5">
                  <StudentAvatar avatar={student.avatar} size={74} ring={false} />
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1B1F47] bg-white text-navy shadow">
                <Settings size={11} aria-hidden="true" />
              </span>
            </Link>

            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-turquoise/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-turquoise">
                <Sparkles size={11} aria-hidden="true" />
                {levelInfo.current}
              </span>
              <h2 className="mt-1 truncate font-display text-2xl font-black text-white">
                {student.name}
              </h2>
              <p className="text-xs font-semibold text-white/60">
                Avatar: {AVATAR_META[student.avatar]?.label ?? "Hero"}
              </p>
            </div>
          </div>

          {/* XP Bar */}
          <div className="relative mt-5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5 text-sunshine">
                <XpCoin size={15} /> {student.xp} XP
              </span>
              <span className="text-white/65">
                {levelInfo.next ? `Next rank: ${levelInfo.next}` : "Max rank reached!"}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={levelInfo.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progress to next rank"
              className="mt-2 h-3.5 overflow-hidden rounded-full border border-white/10 bg-[#10132E] p-0.5"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFC93C] via-[#FFA43B] to-[#F4711C] transition-all duration-500"
                style={{ width: `${Math.max(levelInfo.percent, 6)}%` }}
              />
            </div>
          </div>

          {/* 3 Compact Stat Tiles */}
          <div className="relative mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-xs">
              <Target size={15} className="mx-auto text-sunshine" aria-hidden="true" />
              <p className="mt-1 font-display text-xl font-black text-white">
                {done}/{missions.length}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                Quests
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-xs">
              <XpCoin size={16} />
              <p className="mt-1 font-display text-xl font-black text-sunshine">
                {student.xp}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                XP Earned
              </p>
            </div>

            <Link
              href="/my-stuff"
              className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <Trophy size={15} className="mx-auto text-turquoise" aria-hidden="true" />
              <p className="mt-1 font-display text-xl font-black text-turquoise">
                {unlockedAchievements.length}/{achievements.length}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                Trophies
              </p>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* ===== B. QUEST TRAIL — 5 Missions Roadmap ===== */}
      <section
        aria-label="Quest trail"
        className="rounded-[2rem] border-2 border-navy/10 bg-white p-5 shadow-[0_14px_34px_rgba(27,36,64,0.06)] sm:p-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.26em] text-tangerine">
              <span aria-hidden="true" className="h-[3px] w-6 rounded-full bg-tangerine" />
              Wau Adventure Quest Map
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-navy sm:text-3xl">
              Your 5 Debugging Missions
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-navy/55">
              Solve one bug at a time using{" "}
              <span className="inline-flex items-center gap-1 font-extrabold text-primary">
                <Puzzle size={13} aria-hidden="true" />
                Block Coding
              </span>{" "}
              or{" "}
              <span className="inline-flex items-center gap-1 font-extrabold text-navy">
                <Code2 size={13} aria-hidden="true" />
                JavaScript
              </span>{" "}
              to build a complete game on your phone.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-36 overflow-hidden rounded-full bg-navy/10 p-0.5">
              <div
                className="h-2.5 rounded-full bg-gradient-to-r from-[#2BBFA3] to-[#2D6BFF] transition-all duration-500"
                style={{ width: `${Math.max(missionPercent, 4)}%` }}
              />
            </div>
            <span className="font-display text-sm font-black text-navy">
              {missionPercent}%
            </span>
          </div>
        </div>

        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {missions.map((m, idx) => {
            const status = progress[m.id]?.status ?? "locked";
            const isCurrent = !allCompleted && current.id === m.id;
            const isCompleted = status === "completed";
            const isLocked = status === "locked";

            return (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex h-full flex-col gap-3 rounded-3xl border-2 p-4 transition-all ${
                  isCurrent
                    ? "border-tangerine bg-gradient-to-b from-[#FFF8F1] to-white shadow-[0_12px_26px_rgba(244,113,28,0.18)]"
                    : isCompleted
                      ? "border-emerald-300 bg-emerald-50/50"
                      : "border-navy/10 bg-cream-paper/45 opacity-80"
                }`}
              >
                {/* Top row: Mission node + XP pill */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl font-display text-sm font-black shadow-xs ${
                      isCompleted
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                          ? "bg-tangerine text-white shadow-[0_4px_12px_rgba(244,113,28,0.4)]"
                          : "bg-navy/10 text-navy/45"
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={18} strokeWidth={3} aria-hidden="true" />
                    ) : isLocked ? (
                      <Lock size={15} aria-hidden="true" />
                    ) : (
                      `0${m.order}`
                    )}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-soft px-2.5 py-1 text-[11px] font-extrabold text-tangerine-deep">
                    <XpCoin size={12} /> +{m.xpReward}
                  </span>
                </div>

                {/* Concept pill & title */}
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-lavender-light px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      {conceptLabels[m.programmingConcept] ?? m.programmingConcept}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-tangerine/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-tangerine-deep">
                        Up Next
                      </span>
                    )}
                  </div>
                  <h3
                    className={`mt-2 font-display text-base font-black leading-snug ${
                      isLocked ? "text-navy/50" : "text-navy"
                    }`}
                  >
                    {m.title}
                  </h3>
                </div>

                <p className="text-xs font-medium leading-relaxed text-navy/65">
                  {m.objective}
                </p>

                {/* Bottom CTA / Status */}
                <div className="mt-auto pt-2">
                  {isCompleted ? (
                    <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-100 py-2 text-xs font-extrabold text-emerald-800">
                      <Check size={13} strokeWidth={3} aria-hidden="true" />
                      Completed
                    </span>
                  ) : isCurrent ? (
                    <Link
                      href="/connect"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-tangerine px-3 py-2.5 text-xs font-black text-white shadow-[0_4px_14px_rgba(244,113,28,0.35)] transition-transform hover:scale-[1.02]"
                    >
                      <Link2 size={13} aria-hidden="true" />
                      Play on Go
                    </Link>
                  ) : (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-navy/5 py-2 text-[11px] font-bold text-navy/45">
                      <Lock size={11} aria-hidden="true" />
                      Complete Quest {m.order - 1}
                    </span>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
      </section>

      {/* ===== C. UPCOMING WORLDS + ILMU MENTOR STRIP ===== */}
      <section aria-label="Explore worlds" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.26em] text-primary">
              <span aria-hidden="true" className="h-[3px] w-6 rounded-full bg-primary" />
              Next Worlds
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-navy">
              More Malaysian Adventures Coming Soon
            </h2>
          </div>
          <Link
            href="/games"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
          >
            View all worlds <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {upcoming.map((world) => (
            <div
              key={world.id}
              aria-disabled="true"
              className="group relative overflow-hidden rounded-[1.75rem] border-2 border-navy/10 bg-[#1B1F47] shadow-[var(--shadow-soft)]"
            >
              <div className="relative h-52 overflow-hidden">
                <GameArt
                  thumbnail={world.thumbnail}
                  className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161B3A] via-[#161B3A]/45 to-transparent" />
                <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#FFC93C]/40 bg-[#121636]/90 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-[#FFC93C] backdrop-blur">
                  <Compass size={12} aria-hidden="true" /> Coming Soon
                </span>
              </div>
              <div className="p-5 text-white">
                <h3 className="font-display text-xl font-black text-white">
                  {world.title}
                </h3>
                <p className="mt-1 text-sm font-semibold text-white/70">
                  {world.tagline}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {world.concepts.map((c) => (
                    <span
                      key={c}
                      className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C4B5FD]"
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

      {/* ===== D. ILMU MENTOR CALLOUT ===== */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-[1.75rem] border-2 border-navy/10 bg-white px-6 py-4 shadow-xs sm:flex-row">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1B1F47]">
            <MentorAvatar size={48} emotion="happy" gesture="greeting" />
          </div>
          <div>
            <p className="font-display text-base font-black text-navy">
              Need a hand with a tricky bug?
            </p>
            <p className="text-xs font-semibold text-navy/60">
              ILMU Mentor is built into every mission with voice narration and step-by-step clues!
            </p>
          </div>
        </div>
        <Link
          href="/connect"
          className="btn-primary shrink-0 px-5 py-2.5 text-xs font-extrabold"
        >
          Open Connected Studio
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
