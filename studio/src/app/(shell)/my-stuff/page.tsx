"use client";

import Link from "next/link";
import { Lock, Settings, Zap, Target, TrendingUp, Lightbulb } from "lucide-react";
import { achievements, missions, conceptLabels } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { StudentAvatar, AchievementIcon } from "@/components/artwork";
import { ProgressBar } from "@/components/ui";

// ---------------------------------------------------------------------------
// My Stuff — "their room, not a report card". Avatar identity up top, badge
// collection first, progress journey below. (Former Achievements + Progress.)
// ---------------------------------------------------------------------------

export default function MyStuffPage() {
  const {
    student,
    progress,
    completedCount,
    levelInfo,
    conceptMastery,
    unlockedAchievements,
  } = useProgress();

  const totalHints = missions.reduce(
    (sum, m) => sum + (progress[m.id]?.hintsUsed ?? 0),
    0
  );

  return (
    <div className="space-y-8">
      {/* This is me — the room's doorplate */}
      <section
        aria-label="My profile"
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#2B2B55] to-[#33236B] p-6 text-white sm:p-8"
      >
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <span className="rounded-full bg-white/10 p-2">
            <StudentAvatar avatar={student.avatar} size={76} ring={false} />
          </span>
          <div className="flex-1">
            <h1 className="font-display text-2xl font-black sm:text-3xl">
              {student.name}&apos;s room
            </h1>
            <p className="mt-1 text-sm font-semibold text-white/60">
              {levelInfo.current}
              {levelInfo.next ? ` · ${levelInfo.percent}% to ${levelInfo.next}` : " · top level!"}
            </p>
            <ProgressBar
              percent={levelInfo.percent}
              color="orange"
              className="mt-3"
            />
          </div>
          <div className="flex gap-3">
            <span className="flex flex-col items-center rounded-2xl bg-white/10 px-4 py-3">
              <Zap size={20} className="text-[#FFB86B]" fill="#FFB86B" aria-hidden="true" />
              <span className="mt-1 font-display text-xl font-black">{student.xp}</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-white/50">XP</span>
            </span>
            <span className="flex flex-col items-center rounded-2xl bg-white/10 px-4 py-3">
              <Target size={20} className="text-[#FFB86B]" aria-hidden="true" />
              <span className="mt-1 font-display text-xl font-black">
                {completedCount}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-white/50">
                Missions
              </span>
            </span>
            <span className="flex flex-col items-center rounded-2xl bg-white/10 px-4 py-3">
              <TrendingUp size={20} className="text-[#FFB86B]" aria-hidden="true" />
              <span className="mt-1 font-display text-xl font-black">
                {student.streak}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-white/50">
                Day streak
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Badges first — the shiny collection */}
      <section aria-label="My badges">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl">My badges</h2>
            <p className="mt-1 text-sm text-navy/55">
              {unlockedAchievements.length}/{achievements.length} earned
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((ach) => {
            const unlocked = unlockedAchievements.includes(
              ach.id as (typeof unlockedAchievements)[number]
            );
            return (
              <div
                key={ach.id}
                className={`card flex items-center gap-4 p-5 ${
                  unlocked
                    ? "border-orange/40 bg-gradient-to-br from-orange-light to-white"
                    : "opacity-75"
                }`}
                aria-label={`${ach.name} — ${unlocked ? "unlocked" : "locked"}`}
              >
                <div
                  className={`inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${
                    unlocked ? "bg-white" : "bg-navy/5 grayscale"
                  }`}
                >
                  {unlocked ? (
                    <AchievementIcon icon={ach.icon} />
                  ) : (
                    <Lock size={26} className="text-navy/30" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-extrabold text-navy">
                    {ach.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-navy/60">{ach.description}</p>
                  <p
                    className={`mt-1.5 text-[11px] font-bold ${
                      unlocked ? "text-[#C77A1D]" : "text-navy/40"
                    }`}
                  >
                    {unlocked ? "Earned!" : `Unlock: ${ach.requirement}`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Progress journey — below the badges */}
      <section aria-label="My progress">
        <div className="mb-4">
          <h2 className="text-2xl">My journey</h2>
          <p className="mt-1 text-sm text-navy/55">
            Every number here comes from your real missions.
          </p>
        </div>

        <div className="card p-5">
          <h3 className="font-display text-base font-extrabold text-navy">
            Concepts you&apos;ve practised
          </h3>
          <div className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {(Object.keys(conceptMastery) as Array<keyof typeof conceptMastery>).map(
              (concept) => (
                <ProgressBar
                  key={concept}
                  percent={conceptMastery[concept]}
                  label={conceptLabels[concept]}
                  color={conceptMastery[concept] === 100 ? "success" : "primary"}
                />
              )
            )}
          </div>
        </div>

        <div className="card mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-xs font-bold uppercase tracking-wide text-navy/50">
                <th className="px-4 py-3">Mission</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tries</th>
                <th className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <Lightbulb size={12} aria-hidden="true" /> Hints
                  </span>
                </th>
                <th className="px-4 py-3">XP</th>
              </tr>
            </thead>
            <tbody>
              {missions.map((m) => {
                const mp = progress[m.id];
                return (
                  <tr key={m.id} className="border-b border-navy/5 last:border-0">
                    <td className="px-4 py-3 font-semibold text-navy">
                      {String(m.order).padStart(2, "0")} · {m.title}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          mp?.status === "completed"
                            ? "bg-success-light text-success"
                            : mp?.status === "in-progress"
                              ? "bg-orange-light text-[#C77A1D]"
                              : mp?.status === "available"
                                ? "bg-primary-light text-primary"
                                : "bg-navy/5 text-navy/40"
                        }`}
                      >
                        {mp?.status ?? "locked"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-navy/70">{mp?.attempts ?? 0}</td>
                    <td className="px-4 py-3 text-navy/70">{mp?.hintsUsed ?? 0}</td>
                    <td className="px-4 py-3 font-bold text-[#C77A1D]">
                      {mp?.xpEarned ?? 0}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-navy/5 px-4 py-3 text-xs font-bold text-navy/50">
            Hints used overall: {totalHints} · replaying a mission never repeats XP
          </p>
        </div>
      </section>

      {/* Settings — tucked at the bottom */}
      <div className="flex justify-center pt-2">
        <Link
          href="/settings"
          className="btn-secondary px-5 py-2.5 text-sm"
        >
          <Settings size={16} aria-hidden="true" />
          Settings
        </Link>
      </div>
    </div>
  );
}
