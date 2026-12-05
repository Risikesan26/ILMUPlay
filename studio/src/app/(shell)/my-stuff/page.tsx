"use client";

import Link from "next/link";
import { Sparkles, Target, Zap } from "lucide-react";
import { achievements } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { StudentAvatar, TrophyCup } from "@/components/artwork";
import { ConceptPowerCard, CONCEPT_CARDS } from "@/components/concept-power-cards";
import { ProgressBar } from "@/components/ui";

// ---------------------------------------------------------------------------
// My Stuff — clean personal collection: Profile Banner, Concept Power Cards,
// and Trophy Shelf. No redundant progress bars or duplicate buttons.
// ---------------------------------------------------------------------------

export default function MyStuffPage() {
  const {
    student,
    progress,
    completedCount,
    levelInfo,
    unlockedAchievements,
  } = useProgress();

  const unlockedCardCount = CONCEPT_CARDS.filter(
    (card) => progress[card.missionId]?.status === "completed"
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-8">
      {/* Compact Profile Banner */}
      <section
        aria-label="My profile"
        className="relative overflow-hidden rounded-[2rem] border-2 border-white/10 bg-gradient-to-br from-[#1B1F47] via-[#282E6B] to-[#171A3D] p-6 text-white shadow-[var(--shadow-game)] sm:p-7"
      >
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <Link
            href="/settings"
            title="Edit profile & avatar in Settings"
            className="rounded-full bg-gradient-to-br from-[#FFC93C] via-[#F4711C] to-[#6D4AFF] p-1 shadow-lg transition-transform hover:scale-105"
          >
            <span className="block rounded-full bg-[#1B1F47] p-0.5">
              <StudentAvatar avatar={student.avatar} size={74} ring={false} />
            </span>
          </Link>

          <div className="flex-1">
            <h1 className="font-display text-2xl font-black sm:text-3xl">
              {student.name}&apos;s Collection
            </h1>
            <p className="mt-0.5 text-sm font-semibold text-white/65">
              {levelInfo.current}
              {levelInfo.next ? ` · ${levelInfo.percent}% to ${levelInfo.next}` : " · Max rank!"}
            </p>
            <ProgressBar
              percent={levelInfo.percent}
              color="orange"
              className="mt-3 max-w-md"
            />
          </div>

          <div className="flex gap-3">
            <span className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
              <Zap size={18} className="text-[#FFC93C]" fill="#FFC93C" aria-hidden="true" />
              <span className="mt-1 font-display text-xl font-black">{student.xp}</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-white/55">XP</span>
            </span>
            <span className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
              <Target size={18} className="text-turquoise" aria-hidden="true" />
              <span className="mt-1 font-display text-xl font-black">
                {completedCount}/5
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-white/55">
                Missions
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Concept Power Cards Deck */}
      <section aria-label="Concept Power Cards">
        <div className="mb-4">
          <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.28em] text-primary">
            <span aria-hidden="true" className="h-[3px] w-7 rounded-full bg-primary" />
            Knowledge Deck
          </p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-navy sm:text-3xl">
            Concept Power Cards
            <Sparkles size={20} className="text-tangerine" aria-hidden="true" />
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-navy/55">
            {unlockedCardCount} of {CONCEPT_CARDS.length} collected — tap any unlocked card to flip between Block Coding and JavaScript.
          </p>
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

      {/* Trophy Shelf */}
      <section aria-label="Trophy shelf">
        <div className="mb-4">
          <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.28em] text-tangerine">
            <span aria-hidden="true" className="h-[3px] w-7 rounded-full bg-tangerine" />
            Achievements
          </p>
          <h2 className="mt-1 font-display text-2xl text-navy sm:text-3xl">Trophy Shelf</h2>
          <p className="mt-0.5 text-sm font-semibold text-navy/55">
            {unlockedAchievements.length} of {achievements.length} earned.
          </p>
        </div>

        <div className="rounded-[1.75rem] bg-adventure-navy p-5 shadow-[var(--shadow-game)] sm:p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {achievements.map((ach) => {
              const unlocked = unlockedAchievements.includes(
                ach.id as (typeof unlockedAchievements)[number]
              );
              return (
                <div
                  key={ach.id}
                  title={unlocked ? `${ach.name} — ${ach.description}` : `Locked: ${ach.requirement}`}
                  aria-label={`${ach.name} — ${unlocked ? "earned" : "locked"}`}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center ${
                    unlocked
                      ? "border-sunshine/40 bg-white/10"
                      : "border-white/5 bg-white/5"
                  }`}
                >
                  <TrophyCup owned={unlocked} size={44} />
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
    </div>
  );
}
