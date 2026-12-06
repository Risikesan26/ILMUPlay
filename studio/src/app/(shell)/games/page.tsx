"use client";

import Link from "next/link";
import { useState } from "react";
import { Play, BookOpen, Puzzle, Code2 } from "lucide-react";
import { games, conceptLabels, difficultyLabels } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { GameArt } from "@/components/artwork";
import { DifficultyBadge, ProgressBar } from "@/components/ui";

const FILTERS = ["All Games", "Beginner", "Intermediate", "Advanced"] as const;

export default function GameLibraryPage() {
  const { progress } = useProgress();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All Games");

  const visible = games.filter(
    (g) => filter === "All Games" || difficultyLabels[g.difficulty] === filter
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl">ILMUplay Studio · Debuggable Games</h1>
        <p className="mt-1 text-sm text-navy/60">
          Every game module hides real code bugs. Pair ILMUplay Go, inspect the
          faulty logic, and patch it live in Block Coding or JavaScript.
        </p>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter games by difficulty">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              filter === f
                ? "bg-primary text-white shadow-[0_4px_14px_rgba(40,85,232,0.35)]"
                : "bg-white text-navy/60 hover:bg-lavender-light hover:text-primary"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="card p-8 text-center text-sm text-navy/60">
          No {filter.toLowerCase()} games yet — more adventures are coming soon!
        </p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {visible.map((game) => {
            const completed = game.missionIds.filter(
              (id) => progress[id]?.status === "completed"
            ).length;
            const percent = game.missionIds.length
              ? Math.round((completed / game.missionIds.length) * 100)
              : 0;
            const playable = game.availability === "available";
            if (!playable) {
              return (
                <div
                  key={game.id}
                  aria-disabled="true"
                  className="card group relative overflow-hidden opacity-90"
                >
                  <div className="relative h-44 overflow-hidden">
                    <GameArt thumbnail={game.thumbnail} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-navy/10" />
                    <span className="absolute bottom-3 right-4 rounded-lg bg-navy/85 px-3 py-1.5 text-xs font-extrabold uppercase tracking-widest text-white">
                      Coming soon
                    </span>
                  </div>
                  <div className="space-y-3 p-5">
                    <div>
                      <h2 className="text-xl text-navy">{game.title}</h2>
                      <p className="mt-0.5 text-sm text-navy/60">{game.tagline}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-navy/55">{game.description}</p>
                  </div>
                </div>
              );
            }
            return (
              <Link
                key={game.id}
                href={`/games/${game.id}`}
                className="card group overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="relative h-44 overflow-hidden">
                  <GameArt
                    thumbnail={game.thumbnail}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-navy/50 to-transparent" />
                  <div className="absolute bottom-3 left-4 flex items-center gap-2">
                    <DifficultyBadge difficulty={game.difficulty} />
                  </div>
                </div>
                <div className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl text-navy">{game.title}</h2>
                      <p className="mt-0.5 text-sm text-navy/60">
                        {game.tagline}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {game.concepts.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-lavender-light px-3 py-1 text-xs font-bold text-primary"
                      >
                        {conceptLabels[c]}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-navy/50">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen size={14} aria-hidden="true" />
                      {completed}/{game.missionIds.length} missions
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-paper px-2.5 py-0.5 text-[11px] font-extrabold text-navy/70">
                      <Puzzle size={12} className="text-primary" aria-hidden="true" />
                      Blocks +
                      <Code2 size={12} className="text-tangerine-deep" aria-hidden="true" />
                      JS
                    </span>
                  </div>
                  <ProgressBar percent={percent} color="success" label="Completion" />
                  <span className="btn-primary w-full px-5 py-2.5 text-sm">
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                    {completed > 0 ? "Continue Adventure" : "Start Adventure"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
