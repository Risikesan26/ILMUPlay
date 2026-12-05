"use client";

import Link from "next/link";
import {
  Play,
  Lock,
  Check,
  Trophy,
  Target,
  Sparkles,
  Link2,
  Compass,
  Zap,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { achievements, games, missions } from "@/lib/game-data";
import {
  GameArt,
  MentorMascot,
  PlayerFrame,
  StudentAvatar,
  WauHeroArt,
  XpCoin,
} from "@/components/artwork";

// ---------------------------------------------------------------------------
// PLAYER HOME — the adventure-arcade dashboard: character profile, the
// featured world, locked worlds and the quest trail.
// All data comes from the existing progress store; nothing is faked.
// ---------------------------------------------------------------------------

function getRankTitle(level: number | string): string {
  const num = typeof level === "number" ? level : Number.parseInt(level, 10);
  if (!Number.isNaN(num)) {
    if (num >= 5) return "Master Wau Pilot";
    if (num >= 3) return "Bug Detective";
    if (num >= 2) return "Code Explorer";
  }
  return "Apprentice Coder";
}

export default function PlayPage() {
  const { student, progress, levelInfo, unlockedAchievements } = useProgress();

  const current =
    missions.find((m) => progress[m.id]?.status === "in-progress") ??
    missions.find((m) => progress[m.id]?.status === "available") ??
    missions.slice(-1)[0];

  const wau = games.find((g) => g.id === "wau-adventure")!;
  const done = wau.missionIds.filter(
    (id) => progress[id]?.status === "completed"
  ).length;

  const upcoming = games.filter((g) => g.availability !== "available");
  const rankTitle = getRankTitle(levelInfo.current);

  return (
    <div className="space-y-8 pb-6">
      {/* ===== A. PLAYER PROFILE — arcade hero card ===== */}
      <section
        aria-label="Player profile"
        className="animate-rise relative overflow-hidden rounded-[2rem] border-2 border-white/10 bg-adventure-navy text-cream-paper shadow-[var(--shadow-game)]"
      >
        {/* Ambient radial glows + subtle grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-75"
          style={{
            background:
              "radial-gradient(95% 85% at 90% -15%, rgba(43,191,163,0.38) 0%, transparent 55%), radial-gradient(80% 70% at 5% 115%, rgba(45,107,255,0.35) 0%, transparent 60%), radial-gradient(50% 50% at 50% 10%, rgba(244,113,28,0.16) 0%, transparent 60%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="relative flex flex-wrap items-center gap-6 p-6 sm:gap-8 sm:p-8">
          {/* Character portrait */}
          <div className="relative shrink-0">
            <PlayerFrame size={112} />
            <div className="absolute inset-[14%] grid place-items-center rounded-full">
              <StudentAvatar avatar={student.avatar} size={62} ring={false} />
            </div>
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-adventure-navy bg-gradient-to-r from-tangerine to-[#FF8F3C] px-3.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white shadow-md">
              Lv. {levelInfo.current}
            </span>
          </div>

          {/* Name + Rank + XP Progress */}
          <div className="min-w-60 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise/20 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[.2em] text-turquoise">
                <Sparkles size={12} aria-hidden="true" />
                {rankTitle}
              </span>
            </div>
            <h1 className="mt-1.5 font-display text-3xl leading-tight text-white sm:text-4xl">
              {student.name}
            </h1>

            <div className="mt-4 max-w-md">
              <div className="flex items-center justify-between text-xs font-extrabold text-cream-paper/85">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-sunshine">
                  <XpCoin size={16} /> {student.xp} XP
                </span>
                <span className="text-white/70">
                  {levelInfo.next
                    ? `Next level: ${levelInfo.next} XP`
                    : "Top level reached!"}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={levelInfo.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progress to next level"
                className="mt-2 h-4 overflow-hidden rounded-full border border-white/10 bg-adventure-navy-deep p-0.5"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sunshine via-[#FFA43B] to-tangerine animate-shine transition-all duration-500"
                  style={{ width: `${Math.max(levelInfo.percent, 4)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Flight stats */}
          <div className="flex gap-3 sm:gap-4">
            <div className="group rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-center backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5">
              <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-sunshine/20 text-sunshine">
                <Target size={16} aria-hidden="true" />
              </div>
              <p className="font-display text-2xl leading-none text-sunshine">
                {done}/{missions.length}
              </p>
              <p className="mt-1 text-[10px] font-extrabold uppercase tracking-widest text-cream-paper/65">
                Quests done
              </p>
            </div>

            <Link
              href="/my-stuff"
              className="group rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-center backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/15"
            >
              <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-turquoise/20 text-turquoise">
                <Trophy size={16} aria-hidden="true" />
              </div>
              <p className="font-display text-2xl leading-none text-turquoise">
                {unlockedAchievements.length}/{achievements.length}
              </p>
              <p className="mt-1 text-[10px] font-extrabold uppercase tracking-widest text-cream-paper/65">
                Trophies
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* ===== B. CONTINUE ADVENTURE — the featured game world ===== */}
      <section aria-label="Continue your adventure" className="animate-rise">
        <SectionHeading
          kicker="Now playing"
          title="Continue your adventure"
          sub="Your wau is waiting over the paddy fields — connect Go and fly."
        />

        <div className="group relative overflow-hidden rounded-[2rem] border-2 border-adventure-navy/10 bg-adventure-navy shadow-[var(--shadow-game)]">
          <Link href="/games/wau-adventure" className="block">
            <div className="relative h-72 sm:h-96">
              <WauHeroArt className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
              <div className="absolute inset-0 bg-gradient-to-t from-adventure-navy-deep via-adventure-navy-deep/35 to-transparent" />

              {/* Top floating chapter badge */}
              <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/20 bg-adventure-navy/80 px-3.5 py-1.5 text-xs font-extrabold text-sunshine backdrop-blur-md">
                <Zap size={13} fill="currentColor" aria-hidden="true" />
                CHAPTER 1 · OPEN WORLD
              </div>
            </div>

            <div className="relative flex flex-wrap items-end justify-between gap-5 bg-adventure-navy-deep/95 p-6 sm:p-8">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[.26em] text-sunshine">
                  Now playing · Wau Adventure
                </p>
                <h2 className="mt-1 font-display text-3xl text-white sm:text-4xl">
                  Wau Adventure
                </h2>
                <p className="mt-2 max-w-lg text-sm font-semibold leading-relaxed text-white/80 sm:text-base">
                  Fly a traditional wau bulan over Kelantan&apos;s kampungs and
                  paddy terraces. Chase coins, dodge storm clouds — and debug
                  your kite&apos;s code when things go wrong.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="rounded-xl border border-sunshine/30 bg-sunshine/15 px-3.5 py-1.5 text-xs font-extrabold text-sunshine">
                    Current quest: {current.title}
                  </span>
                  <div
                    className="flex items-center gap-1.5"
                    aria-label={`${done} of ${missions.length} quests completed`}
                  >
                    {missions.map((m) => (
                      <span
                        key={m.id}
                        className={`h-2.5 w-7 rounded-full transition-colors ${
                          progress[m.id]?.status === "completed"
                            ? "bg-turquoise shadow-[0_0_8px_rgba(43,191,163,0.7)]"
                            : current.id === m.id
                              ? "bg-tangerine"
                              : "bg-white/20"
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-xs font-extrabold text-white/75">
                      {done}/{missions.length}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="btn-adventure min-h-13 px-7 text-base sm:text-lg">
                  <Play size={19} fill="currentColor" aria-hidden="true" />
                  Continue adventure
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ===== C. QUEST TRAIL — missions as a journey with a path ===== */}
      <section aria-label="Quest trail" className="animate-rise">
        <SectionHeading
          kicker="Adventure log"
          title="Your quest trail"
          sub="Five quests across the flight. Beat one, unlock the next."
        />
        <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {/* Connecting path behind the cards (desktop) */}
          <div
            aria-hidden="true"
            className="quest-path absolute left-0 right-0 top-8 hidden lg:block"
          />
          {missions.map((m) => {
            const status = progress[m.id]?.status ?? "locked";
            const isCurrent = current.id === m.id;
            return (
              <li
                key={m.id}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex h-full flex-col gap-3 rounded-3xl border-2 p-4 transition-all duration-200 ${
                  isCurrent
                    ? "border-tangerine bg-white shadow-[0_12px_28px_rgba(244,113,28,0.22)] hover:-translate-y-1"
                    : status === "completed"
                      ? "border-turquoise bg-turquoise-soft/65 shadow-[var(--shadow-soft)] hover:-translate-y-1"
                      : status === "in-progress"
                        ? "border-electric bg-white shadow-[var(--shadow-soft)] hover:-translate-y-1"
                        : "border-navy/10 bg-white/65 opacity-80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`quest-node h-12 w-12 text-sm shadow-sm ${
                      status === "completed"
                        ? "border-turquoise bg-turquoise text-white"
                        : isCurrent
                          ? "border-tangerine-deep bg-tangerine text-white"
                          : status === "in-progress"
                            ? "border-electric-deep bg-electric text-white"
                            : "border-navy/15 bg-cream-deep text-navy/45"
                    }`}
                  >
                    {status === "completed" ? (
                      <Check size={18} strokeWidth={3.5} aria-hidden="true" />
                    ) : (
                      String(m.order).padStart(2, "0")
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-soft px-2.5 py-1 text-[11px] font-extrabold text-tangerine-deep">
                    <XpCoin size={13} /> +{m.xpReward}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-navy/45">
                      Quest {String(m.order).padStart(2, "0")}
                    </p>
                    {isCurrent && (
                      <span className="rounded-full bg-tangerine/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-tangerine-deep">
                        Active
                      </span>
                    )}
                  </div>
                  <h3
                    className={`mt-0.5 font-display text-[15px] leading-tight ${
                      status === "locked" ? "text-navy/50" : "text-navy"
                    }`}
                  >
                    {m.title}
                  </h3>
                </div>

                <p className="text-xs leading-snug text-navy/65">{m.objective}</p>

                <div className="mt-auto pt-1">
                  {status === "completed" ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-turquoise">
                      <Check size={13} strokeWidth={3} aria-hidden="true" />
                      Quest complete
                    </span>
                  ) : isCurrent ? (
                    <Link
                      href="/connect"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-tangerine px-3 py-2 text-xs font-black text-white shadow-[0_4px_12px_rgba(244,113,28,0.3)] transition-all hover:brightness-110"
                    >
                      <Link2 size={13} aria-hidden="true" />
                      Connect Go to play
                    </Link>
                  ) : status === "in-progress" ? (
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-electric">
                      In progress
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-navy/40">
                      <Lock size={11} aria-hidden="true" />
                      Locked
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ===== D. EXPLORE WORLDS — upcoming realms ===== */}
      <section aria-label="Explore worlds" className="animate-rise">
        <SectionHeading
          kicker="World map"
          title="Explore worlds"
          sub="One world is open. Two more are waiting beyond the horizon."
        />
        <div className="grid gap-5 sm:grid-cols-2">
          {upcoming.map((world) => (
            <div
              key={world.id}
              aria-disabled="true"
              className={`group relative overflow-hidden rounded-[1.75rem] border-2 border-navy/10 shadow-[var(--shadow-soft)] ${
                world.thumbnail === "rimba" ? "bg-turquoise-soft" : "bg-cream-deep"
              }`}
            >
              <div className="relative h-56 overflow-hidden sm:h-64">
                <GameArt
                  thumbnail={world.thumbnail}
                  className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                    world.thumbnail === "rimba"
                      ? "opacity-75 saturate-[.85]"
                      : "opacity-90"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-adventure-navy-deep/95 via-adventure-navy/35 to-transparent" />
                <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-adventure-navy/80 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-white/95 backdrop-blur-sm">
                  <Lock size={12} aria-hidden="true" /> Locked
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[.22em] text-sunshine">
                  <Compass size={12} aria-hidden="true" />
                  Coming soon
                </span>
                <h3 className="mt-1 font-display text-2xl text-white">
                  {world.title}
                </h3>
                <p className="mt-1 max-w-sm text-sm font-semibold leading-snug text-white/75">
                  {world.tagline}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== E. MENTOR TIP CARD ===== */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border-2 border-navy/10 bg-white/85 px-6 py-4 shadow-[var(--shadow-soft)] sm:flex-row">
        <div className="flex items-center gap-3.5">
          <MentorMascot size={48} />
          <div>
            <p className="font-display text-base text-navy">
              Stuck on a tricky bug?
            </p>
            <p className="text-xs font-semibold text-navy/60">
              Your AI coding mentor is waiting inside every mission to give hints — never spoilers!
            </p>
          </div>
        </div>
        <Link
          href="/connect"
          className="btn-secondary shrink-0 px-4 py-2 text-xs font-extrabold"
        >
          Open Studio Link →
        </Link>
      </div>
    </div>
  );
}

// Section heading — bold display typography with a tangerine kicker
function SectionHeading({
  kicker,
  title,
  sub,
}: {
  kicker: string;
  title: string;
  sub: string;
}) {
  return (
    <div className="mb-4">
      <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.28em] text-tangerine">
        <span aria-hidden="true" className="h-[3px] w-7 rounded-full bg-tangerine" />
        {kicker}
      </p>
      <h2 className="mt-1.5 font-display text-2xl text-navy sm:text-3xl">{title}</h2>
      <p className="mt-0.5 text-sm font-semibold text-navy/55">{sub}</p>
    </div>
  );
}
