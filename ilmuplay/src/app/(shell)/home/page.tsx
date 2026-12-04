"use client";

import Link from "next/link";
import { ArrowRight, Flame, Gamepad2, Play, Sparkles, Trophy } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { games, getGame, getMission, missions } from "@/lib/game-data";
import { GameArt, MentorMascot } from "@/components/artwork";
import { ProgressBar, DifficultyBadge } from "@/components/ui";

// ---------------------------------------------------------------------------
// Play — the single home for kids. "Today's mission" leads, then the games.
// (Former Home + Explore Games + My Missions, merged.)
// ---------------------------------------------------------------------------

export default function PlayPage() {
  const { student, progress, completedCount, lastMissionId, unlockedAchievements } = useProgress();
  const lastMission = lastMissionId ? getMission(lastMissionId) : null;
  const nextMission =
    missions.find(
      (m) => progress[m.id]?.status === "in-progress"
    ) ??
    missions.find((m) => progress[m.id]?.status === "available") ??
    null;
  const mission = lastMission?.id &&
    progress[lastMission.id]?.status !== "completed"
    ? lastMission
    : nextMission;
  const game = mission ? getMission(mission.id) && getGame(mission.gameId) : null;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Today's mission — always the first thing a kid sees */}
      <section
        aria-label="Today's mission"
        className="relative isolate overflow-hidden rounded-[2rem] bg-[#3156D9] px-6 py-8 text-white shadow-[0_12px_32px_rgba(49,86,217,.2)] sm:px-10 sm:py-10"
      >
        <div className="pointer-events-none absolute -right-8 -top-4 -z-10 opacity-35 sm:right-4">
          <GameArt thumbnail="wau" className="h-48 w-64 rotate-6 object-cover sm:h-60 sm:w-80" />
        </div>
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold">
            <Sparkles size={14} aria-hidden="true" /> TODAY&apos;S MISSION
          </span>
          {mission && game ? (
            <>
              <h1 className="mt-4 text-2xl leading-tight sm:text-3xl">
                {mission.title}
              </h1>
              <p className="mt-2 text-sm font-medium leading-relaxed text-white/80">
                {mission.objective}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-white/15 px-3 py-1">
                  Mission {String(mission.order).padStart(2, "0")} · {game.title}
                </span>
                <DifficultyBadge difficulty={mission.difficulty} />
              </div>
              <Link
                href={`/play/${game.id}/${mission.id}`}
                className="btn mt-6 min-h-12 bg-[#FFD166] px-6 text-sm font-extrabold text-[#332A17] shadow-lg hover:brightness-105"
              >
                <Play size={17} fill="currentColor" aria-hidden="true" />
                {progress[mission.id]?.status === "in-progress" ? "Keep playing" : "Start mission"}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <h1 className="mt-4 text-3xl leading-tight sm:text-4xl">
                All missions complete — you star!
              </h1>
              <p className="mt-2 text-sm font-medium text-white/80">
                New adventures are on the way. Replay any mission from the maps below.
              </p>
              <Link
                href="/games/wau-adventure"
                className="btn mt-6 min-h-12 bg-[#FFD166] px-6 text-sm font-extrabold text-[#332A17] shadow-lg hover:brightness-105"
              >
                <Gamepad2 size={18} aria-hidden="true" /> Replay an adventure
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Streak + stars summary */}
      <section className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="flex items-center gap-4 rounded-[1.75rem] bg-[#FFF1D8] p-5 sm:p-6">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-[#D98224]">
            <Flame size={27} fill="currentColor" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg">
              {student.streak
                ? `${student.streak} day${student.streak === 1 ? "" : "s"} in a row!`
                : "Ready for your first star?"}
            </p>
            <p className="mt-0.5 text-sm text-navy/60">
              {completedCount} {completedCount === 1 ? "mission" : "missions"} finished
            </p>
          </div>
        </div>
        <Link
          href="/my-stuff"
          className="flex items-center justify-between gap-5 rounded-[1.75rem] bg-[#EDE8FF] p-5 text-navy transition hover:bg-[#E4DCFF] sm:min-w-56 sm:p-6"
        >
          <span className="flex items-center gap-3">
            <Trophy size={24} className="text-[#7957D5]" aria-hidden="true" />
            <span>
              <span className="block text-lg">My stars</span>
              <span className="block text-sm text-navy/55">
                {unlockedAchievements.length} earned
              </span>
            </span>
          </span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      {/* The games — "Home should just be the games" */}
      <section aria-label="Choose an adventure">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl">Choose an adventure</h2>
            <p className="mt-1 text-sm text-navy/55">Which world shall we explore?</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {games.map((item) => {
            const done = item.missionIds.filter(
              (id) => progress[id]?.status === "completed"
            ).length;
            const percent = Math.round((done / item.missionIds.length) * 100);
            return (
              <Link
                key={item.id}
                href={`/games/${item.id}`}
                className="group overflow-hidden rounded-[1.75rem] border border-navy/5 bg-white shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1"
              >
                <div className="relative h-40 overflow-hidden sm:h-48">
                  <GameArt
                    thumbnail={item.thumbnail}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-navy">
                    {done > 0 ? "In progress" : "Let's play!"}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-xl">{item.title}</h3>
                  <p className="mt-1 text-sm text-navy/55">{item.tagline}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <ProgressBar percent={percent} color="success" className="flex-1" />
                    <span className="text-xs font-bold text-navy/50">
                      {done}/{item.missionIds.length}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-center gap-3 pb-2 text-center text-sm font-semibold text-navy/50">
        <MentorMascot size={42} />
        <span>
          Need a hint? Ask your friendly mentor
          <br className="sm:hidden" /> inside a mission!
        </span>
      </div>
    </div>
  );
}
