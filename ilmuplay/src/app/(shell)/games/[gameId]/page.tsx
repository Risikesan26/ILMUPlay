"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Lock,
  CheckCircle2,
  PlayCircle,
  ChevronRight,
  MousePointer,
  MoveHorizontal,
  Sparkles,
  ListChecks,
} from "lucide-react";
import { getGame, getMissionsForGame, conceptLabels } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { GameArt } from "@/components/artwork";
import { DifficultyBadge, ProgressBar, MockBadge } from "@/components/ui";
import { ReactNode } from "react";

const statusVisual: Record<
  string,
  { ring: string; bg: string; icon: ReactNode; label: string }
> = {
  completed: {
    ring: "ring-success/40",
    bg: "bg-success",
    icon: <CheckCircle2 size={22} aria-hidden="true" />,
    label: "Completed",
  },
  "in-progress": {
    ring: "ring-orange/50",
    bg: "bg-orange",
    icon: <PlayCircle size={22} aria-hidden="true" />,
    label: "In Progress",
  },
  available: {
    ring: "ring-primary/40",
    bg: "bg-primary",
    icon: <PlayCircle size={22} aria-hidden="true" />,
    label: "Ready to Play",
  },
  locked: {
    ring: "ring-navy/10",
    bg: "bg-navy/15",
    icon: <Lock size={20} aria-hidden="true" />,
    label: "Locked",
  },
};

export default function GameDetailsPage() {
  const params = useParams<{ gameId: string }>();
  const gameId = params.gameId;
  const game = getGame(gameId);
  const { progress } = useProgress();

  if (!game) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl">Game not found</h1>
        <Link href="/games" className="btn-primary mt-4 px-5 py-2 text-sm">
          Back to Games
        </Link>
      </div>
    );
  }

  const gameMissions = getMissionsForGame(gameId);
  const completed = gameMissions.filter(
    (m) => progress[m.id]?.status === "completed"
  ).length;
  const percent = Math.round((completed / gameMissions.length) * 100);

  const learningObjectives = [
    "Understand how variables store and update game data",
    "Fix real bugs using operators and conditions",
    "Discover how loops keep games alive",
    "Learn how functions package special powers",
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="card overflow-hidden">
        <div className="relative h-56 sm:h-72">
          <GameArt thumbnail={game.thumbnail} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/20 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5">
            <div className="flex flex-wrap items-center gap-2">
              <DifficultyBadge difficulty={game.difficulty} />
              {game.concepts.slice(0, 3).map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-primary"
                >
                  {conceptLabels[c]}
                </span>
              ))}
            </div>
            <h1 className="mt-2 text-2xl text-white sm:text-3xl">{game.title}</h1>
          </div>
        </div>
        <div className="grid gap-6 p-6 lg:grid-cols-2">
          <div>
            <h2 className="text-lg">About this game</h2>
            <p className="mt-2 text-sm leading-relaxed text-navy/70">
              {game.description}
            </p>
            <div className="mt-4">
              <ProgressBar
                percent={percent}
                label={`Missions completed (${completed}/${gameMissions.length})`}
                color="success"
              />
            </div>
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl bg-lavender-light p-4">
              <h3 className="flex items-center gap-2 text-sm">
                <ListChecks size={16} className="text-primary" aria-hidden="true" />
                Learning objectives
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-navy/70">
                {learningObjectives.map((o) => (
                  <li key={o} className="flex gap-2">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-primary/60" aria-hidden="true" />
                    {o}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-orange-light p-4">
              <h3 className="flex items-center gap-2 text-sm">
                <MousePointer size={16} className="text-[#C77A1D]" aria-hidden="true" />
                Controls
              </h3>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold text-navy/70">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5">
                  <MoveHorizontal size={13} aria-hidden="true" /> Arrow keys to steer
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5">
                  <Sparkles size={13} aria-hidden="true" /> Space for special power
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission map */}
      <section aria-label="Mission map">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl">Mission Map</h2>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-navy/50">
            <MockBadge visible={process.env.NODE_ENV !== "production"} /> mock validation engine
          </span>
        </div>

        <div className="relative">
          {/* Connecting path (desktop: horizontal, mobile: vertical) */}
          <svg
            className="pointer-events-none absolute left-1/2 top-0 hidden h-full w-6 -translate-x-1/2 lg:hidden"
            aria-hidden="true"
          />
          <div className="space-y-4 lg:relative">
            {/* horizontal path on large screens */}
            <svg
              className="pointer-events-none absolute left-0 right-0 top-10 hidden h-1 w-full text-navy/15 lg:block"
              aria-hidden="true"
            >
              <line
                x1="4%"
                y1="2"
                x2="96%"
                y2="2"
                stroke="currentColor"
                strokeWidth="3"
                className="mission-path"
              />
            </svg>

            <ol className="grid gap-4 lg:grid-cols-5">
              {gameMissions.map((mission) => {
                const status = progress[mission.id]?.status ?? "locked";
                const visual = statusVisual[status];
                const locked = status === "locked";
                let lockedReason: string | null = null;
                if (locked && mission.prerequisites[0]) {
                  const prereq = gameMissions.find(
                    (m) => m.id === mission.prerequisites[0]
                  );
                  lockedReason = `Complete Mission ${String(
                    prereq?.order ?? 1
                  ).padStart(2, "0")} to unlock this mission.`;
                } else if (locked) {
                  lockedReason = "Complete earlier missions to unlock this one.";
                }

                const inner = (
                  <div
                    className={`card relative flex h-full flex-col gap-3 p-5 transition-all ${
                      locked
                        ? "opacity-70"
                        : "hover:-translate-y-1 hover:shadow-lift"
                    } ${status === "available" || status === "in-progress" ? "border-primary/30" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-full text-white ring-4 ${visual.bg} ${visual.ring} ${
                          status === "completed" ? "bg-success" : visual.bg
                        }`}
                      >
                        {visual.icon}
                      </span>
                      <span className="rounded-full bg-lavender-light px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary">
                        {conceptLabels[mission.programmingConcept]}
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-navy/40">
                        Mission {String(mission.order).padStart(2, "0")}
                      </p>
                      <h3 className="text-base leading-snug text-navy">
                        {mission.title}
                      </h3>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-navy/60">
                      {mission.description}
                    </p>
                    <div className="mt-auto flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${
                          status === "completed"
                            ? "text-success"
                            : locked
                              ? "text-navy/40"
                              : "text-primary"
                        }`}
                      >
                        {visual.label}
                      </span>
                      {!locked && (
                        <ChevronRight
                          size={16}
                          className="text-primary/60"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    {locked && lockedReason && (
                      <p className="rounded-xl bg-navy/5 px-3 py-2 text-[11px] font-semibold text-navy/50">
                        {lockedReason}
                      </p>
                    )}
                  </div>
                );

                return (
                  <li key={mission.id}>
                    {locked ? (
                      <div
                        aria-disabled="true"
                        title={lockedReason ?? "Locked"}
                        className="cursor-not-allowed"
                      >
                        {inner}
                      </div>
                    ) : (
                      <Link
                        href={`/play/${game.id}/${mission.id}`}
                        aria-label={`Open Mission ${mission.order}: ${mission.title}`}
                      >
                        {inner}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
