"use client";

import Link from "next/link";
import { Settings, Zap, Target, TrendingUp, Sparkles } from "lucide-react";
import { achievements, conceptLabels, missions } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { useLearning } from "@/lib/learning-analytics";
import { StudentAvatar, TrophyCup } from "@/components/artwork";
import { ConceptPowerCard, CONCEPT_CARDS } from "@/components/concept-power-cards";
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
    unlockedAchievements,
  } = useProgress();
  const learning = useLearning();

  const unlockedCardCount = CONCEPT_CARDS.filter(
    (card) => progress[card.missionId]?.status === "completed"
  ).length;

  // Learning analytics per concept — never just "bugs fixed".
  const conceptStats = Object.fromEntries(
    (Object.keys(conceptLabels) as Array<keyof typeof conceptLabels>).map((concept) => {
      const conceptMissions = missions.filter((m) => m.programmingConcept === concept);
      let applied = 0;
      for (const mission of conceptMissions) {
        const record = learning.snapshot.missions[mission.id];
        if (!record) continue;
        if (record.apply.fixed) applied++;
      }
      return [concept, { applied, total: conceptMissions.length }];
    })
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

      {/* Concept Power Cards Deck — collectible CS knowledge cards */}
      <section aria-label="Concept Power Cards">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.28em] text-primary">
              <span aria-hidden="true" className="h-[3px] w-7 rounded-full bg-primary" />
              Knowledge Deck
            </p>
            <h2 className="mt-1.5 flex items-center gap-2 font-display text-2xl text-navy sm:text-3xl">
              Concept Power Cards
              <Sparkles size={20} className="text-tangerine" aria-hidden="true" />
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-navy/55">
              {unlockedCardCount} of {CONCEPT_CARDS.length} collected — tap any unlocked card to flip between Blocks and real JavaScript!
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONCEPT_CARDS.map((card) => (
            <ConceptPowerCard
              key={card.missionId}
              card={card}
              unlocked={progress[card.missionId]?.status === "completed"}
            />
          ))}
        </div>
      </section>

      {/* Trophy shelf — the shiny collection */}
      <section aria-label="Trophy shelf">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.28em] text-tangerine">
              <span aria-hidden="true" className="h-[3px] w-7 rounded-full bg-tangerine" />
              Collection
            </p>
            <h2 className="mt-1.5 font-display text-2xl text-navy sm:text-3xl">Trophy shelf</h2>
            <p className="mt-0.5 text-sm font-semibold text-navy/55">
              {unlockedAchievements.length} of {achievements.length} earned — fix more bugs to fill the shelf.
            </p>
          </div>
        </div>
        <div className="rounded-[1.75rem] bg-adventure-navy p-5 shadow-[var(--shadow-game)] sm:p-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {achievements.map((ach) => {
              const unlocked = unlockedAchievements.includes(
                ach.id as (typeof unlockedAchievements)[number]
              );
              return (
                <div
                  key={ach.id}
                  title={unlocked ? `${ach.name} — ${ach.description}` : `Locked: ${ach.requirement}`}
                  aria-label={`${ach.name} — ${unlocked ? "earned" : "locked"}`}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-3.5 text-center ${
                    unlocked
                      ? "border-sunshine/40 bg-white/10"
                      : "border-white/5 bg-white/5"
                  }`}
                >
                  <TrophyCup owned={unlocked} size={48} />
                  <p
                    className={`text-[10px] font-extrabold uppercase leading-tight tracking-wide ${
                      unlocked ? "text-white" : "text-white/35"
                    }`}
                  >
                    {ach.name}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Progress journey — below the badges */}
      <section aria-label="My progress">
        <div className="mb-4">
          <h2 className="text-2xl">My journey</h2>
          <p className="mt-1 text-sm text-navy/55">
            Every number here comes from your real missions — not bug counts.
          </p>
        </div>

        <div className="card p-5">
          <h3 className="font-display text-base font-extrabold text-navy">
            Concepts practised
          </h3>
          <div className="mt-4 space-y-5">
            {(Object.keys(conceptStats) as Array<keyof typeof conceptStats>).map((concept) => {
              const stats = conceptStats[concept];
              return (
                <div key={concept}>
                  <p className="mb-2 text-sm font-bold text-navy">
                    {conceptLabels[concept]}
                  </p>
                  <ProgressBar
                    percent={stats.total ? Math.round((stats.applied / stats.total) * 100) : 0}
                    label={`Missions completed ${stats.applied}/${stats.total}`}
                    color={stats.applied === stats.total ? "success" : "primary"}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-primary/5 p-4 text-center">
              <p className="font-display text-2xl font-black text-primary">{completedCount}</p>
              <p className="text-xs font-bold text-navy/55">missions completed</p>
            </div>
            <div className="rounded-2xl bg-primary/5 p-4 text-center">
              <p className="font-display text-2xl font-black text-primary">
                {missions.reduce((sum, m) => sum + (learning.snapshot.missions[m.id]?.apply.hintsUsed ?? 0), 0)}
              </p>
              <p className="text-xs font-bold text-navy/55">hints used</p>
            </div>
          </div>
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
