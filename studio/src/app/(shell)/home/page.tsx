"use client";

import Link from "next/link";
import { Play, Lock, Check } from "lucide-react";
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

  return (
    <div className="space-y-7">
      {/* ===== A. PLAYER PROFILE — a character card, not an account ===== */}
      <section
        aria-label="Player profile"
        className="animate-rise relative overflow-hidden rounded-[1.75rem] bg-adventure-navy text-cream-paper shadow-[var(--shadow-game)]"
      >
        {/* turquoise glow backdrop with drifting coins */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(120% 90% at 85% -10%, rgba(43,191,163,0.35) 0%, transparent 55%), radial-gradient(90% 70% at 0% 110%, rgba(45,107,255,0.3) 0%, transparent 60%)",
          }}
        />
        <div className="relative flex flex-wrap items-center gap-6 p-6 sm:gap-8 sm:p-7">
          {/* character portrait — ready for future customisation */}
          <div className="relative">
            <PlayerFrame size={104} />
            <div className="absolute inset-[14%] grid place-items-center rounded-full">
              <StudentAvatar avatar={student.avatar} size={58} ring={false} />
            </div>
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-tangerine px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md">
              Lv. {levelInfo.current}
            </span>
          </div>

          {/* name + XP */}
          <div className="min-w-60 flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[.26em] text-turquoise">
              Player profile
            </p>
            <h1 className="mt-0.5 font-display text-3xl leading-tight text-white sm:text-4xl">
              {student.name}
            </h1>

            <div className="mt-3 max-w-md">
              <div className="flex items-center justify-between text-xs font-extrabold text-cream-paper/80">
                <span className="inline-flex items-center gap-1.5">
                  <XpCoin size={18} /> {student.xp} XP
                </span>
                <span>
                  {levelInfo.next ? `Next level: ${levelInfo.next}` : "Top level reached!"}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={levelInfo.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progress to next level"
                className="mt-1.5 h-3.5 overflow-hidden rounded-full bg-adventure-navy-deep"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sunshine to-tangerine animate-shine"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>
            </div>
          </div>

          {/* flight stats */}
          <div className="flex gap-3">
            <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur-sm">
              <p className="font-display text-2xl leading-none text-sunshine">
                {done}/{missions.length}
              </p>
              <p className="mt-1 text-[10px] font-extrabold uppercase tracking-widest text-cream-paper/60">
                Quests done
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur-sm">
              <p className="font-display text-2xl leading-none text-turquoise">
                {unlockedAchievements.length}/{achievements.length}
              </p>
              <p className="mt-1 text-[10px] font-extrabold uppercase tracking-widest text-cream-paper/60">
                Trophies
              </p>
            </div>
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
        <Link
          href="/games/wau-adventure"
          className="group relative block overflow-hidden rounded-[1.75rem] shadow-[var(--shadow-game)]"
        >
          <div className="relative h-72 sm:h-96">
            <WauHeroArt className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
            <div className="absolute inset-0 bg-gradient-to-t from-adventure-navy-deep via-adventure-navy-deep/25 to-transparent" />
          </div>
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[.26em] text-sunshine">
                Now playing · Wau Adventure
              </p>
              <h2 className="mt-1 font-display text-3xl text-white sm:text-5xl">
                Wau Adventure
              </h2>
              <p className="mt-2 max-w-lg text-sm font-semibold leading-relaxed text-white/85 sm:text-base">
                Fly a traditional wau bulan over Kelantan&apos;s kampungs and
                paddy terraces. Chase coins, dodge storm clouds — and debug
                your kite&apos;s code when things go wrong.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="rounded-xl bg-sunshine/20 px-3 py-1.5 text-xs font-extrabold text-sunshine backdrop-blur-sm">
                  Current quest: {current.title}
                </span>
                <div className="flex items-center gap-1.5" aria-label={`${done} of ${missions.length} quests completed`}>
                  {missions.map((m) => (
                    <span
                      key={m.id}
                      className={`h-2.5 w-8 rounded-full ${
                        progress[m.id]?.status === "completed"
                          ? "bg-turquoise"
                          : "bg-white/25"
                      }`}
                    />
                  ))}
                  <span className="ml-1.5 text-xs font-extrabold text-white/75">
                    {done}/{missions.length}
                  </span>
                </div>
              </div>
            </div>
            <span className="btn-adventure min-h-14 px-8 text-lg">
              <Play size={20} fill="currentColor" aria-hidden="true" />
              Continue adventure
            </span>
          </div>
        </Link>
      </section>

      {/* ===== C. EXPLORE WORLDS — one open, two on the horizon ===== */}
      <section aria-label="Explore worlds" className="animate-rise">
        <SectionHeading
          kicker="World map"
          title="Explore worlds"
          sub="One world is open. Two more are waiting beyond the horizon."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {upcoming.map((world) => (
            <div
              key={world.id}
              aria-disabled="true"
              className={`relative overflow-hidden rounded-[1.5rem] shadow-[var(--shadow-soft)] ${
                world.thumbnail === "rimba" ? "bg-turquoise-soft" : "bg-cream-deep"
              }`}
            >
              <div className="relative h-52 overflow-hidden sm:h-60">
                <GameArt
                  thumbnail={world.thumbnail}
                  className={`h-full w-full object-cover ${
                    world.thumbnail === "rimba"
                      ? "opacity-70 saturate-[.85]"
                      : "opacity-90"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-adventure-navy-deep/90 via-adventure-navy/20 to-transparent" />
                <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-adventure-navy/70 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-white/90 backdrop-blur-sm">
                  <Lock size={12} aria-hidden="true" /> Locked
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <h3 className="font-display text-2xl text-white">{world.title}</h3>
                <p className="mt-1 max-w-sm text-sm font-semibold leading-snug text-white/70">
                  {world.tagline}
                </p>
                <p className="mt-2 text-[11px] font-extrabold uppercase tracking-[.22em] text-sunshine/90">
                  Coming soon
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== D. QUEST TRAIL — missions as a journey with a path ===== */}
      <section aria-label="Quest trail" className="animate-rise">
        <SectionHeading
          kicker="Adventure log"
          title="Your quest trail"
          sub="Five quests across the flight. Beat one, unlock the next."
        />
        <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {/* the connecting path behind the cards (desktop) */}
          <div
            aria-hidden="true"
            className="quest-path absolute left-0 right-0 top-7 hidden lg:block"
          />
          {missions.map((m) => {
            const status = progress[m.id]?.status ?? "locked";
            const isCurrent = current.id === m.id;
            return (
              <li
                key={m.id}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex h-full flex-col gap-2.5 rounded-2xl border-2 p-4 ${
                  isCurrent
                    ? "border-tangerine bg-white shadow-[0_8px_22px_rgba(244,113,28,0.22)]"
                    : status === "completed"
                      ? "border-turquoise bg-turquoise-soft/60"
                      : status === "in-progress"
                        ? "border-electric bg-white"
                        : "border-navy/10 bg-white/60 opacity-75"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`quest-node h-12 w-12 text-sm ${
                      status === "completed"
                        ? "bg-turquoise text-white border-turquoise"
                        : isCurrent
                          ? "bg-tangerine text-white border-tangerine-deep"
                          : status === "in-progress"
                            ? "bg-electric text-white border-electric-deep"
                            : "bg-cream-deep text-navy/45 border-navy/15"
                    }`}
                  >
                    {status === "completed" ? (
                      <Check size={18} strokeWidth={3.5} aria-hidden="true" />
                    ) : (
                      String(m.order).padStart(2, "0")
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-soft px-2.5 py-1 text-[11px] font-extrabold text-tangerine-deep">
                    <XpCoin size={13} /> {m.xpReward}
                  </span>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-navy/40">
                    Quest {String(m.order).padStart(2, "0")}
                  </p>
                  <h3
                    className={`font-display text-[15px] leading-tight ${
                      status === "locked" ? "text-navy/45" : "text-navy"
                    }`}
                  >
                    {m.title}
                  </h3>
                </div>
                <p className="text-xs leading-snug text-navy/60">{m.objective}</p>
                <p className="mt-auto text-[11px] font-extrabold uppercase tracking-wide">
                  {status === "completed" ? (
                    <span className="text-turquoise">Quest complete</span>
                  ) : isCurrent ? (
                    <Link
                      href="/connect"
                      className="text-tangerine underline underline-offset-2"
                    >
                      Connect Go to play
                    </Link>
                  ) : status === "in-progress" ? (
                    <span className="text-electric">In progress</span>
                  ) : (
                    <span className="text-navy/35">Locked</span>
                  )}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* mentor nudge */}
      <div className="flex items-center justify-center gap-3 pb-2 text-center text-sm font-semibold text-navy/55">
        <MentorMascot size={42} />
        <span>
          Stuck on a bug? Ask your mentor
          <br className="sm:hidden" /> inside a mission!
        </span>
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
