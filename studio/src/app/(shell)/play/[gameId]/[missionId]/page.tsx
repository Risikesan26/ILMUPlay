"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Play,
  Pause,
  RotateCcw,
  Code2,
  AlertTriangle,
  Target,
  Sparkles,
  ArrowLeft,
  Gamepad2,
} from "lucide-react";
import { getGame, getMission } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { gameEngineService, mockGameEngine } from "@/lib/services";
import type { GameEvent, GamePhase, MissionProgram } from "@/lib/types";
import { MockBadge, DifficultyBadge } from "@/components/ui";

// ---------------------------------------------------------------------------
// ILMUplay Go — game player. Hosts the game engine through the
// GameEngineAdapter contract. The canvas below renders the mock engine's
// state; when Dakshina's real engine lands, only the adapter changes.
// ---------------------------------------------------------------------------

export default function GamePlayerPage() {
  const params = useParams<{ gameId: string; missionId: string }>();
  const { gameId, missionId } = params;
  const game = getGame(gameId);
  const mission = getMission(missionId);
  const { setLastMission, recordAttempt, progress } = useProgress();

  const [phase, setPhase] = useState<GamePhase>("idle");
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [bugSpotted, setBugSpotted] = useState(false);
  const [lastEvent, setLastEvent] = useState<GameEvent | null>(null);
  const programRef = useRef<MissionProgram | null>(null);

  // Initialise engine with the mission's broken code and subscribe to its
  // events. Subscription is created AFTER initialisation so no event can be
  // observed before the engine is in a clean state; the unsubscribe keeps
  // Strict Mode double-mounts from stacking listeners.
  useEffect(() => {
    if (!mission) return;
    programRef.current = mission.initialIr;
    gameEngineService.initialiseGame(gameId, missionId, mission.initialIr);
    mockGameEngine.resetState();
    setScore(0);
    setCoins(0);
    setPhase("idle");
    setBugSpotted(false);
    setLastEvent(null);

    const unsubscribe = gameEngineService.subscribeToGameEvents((event) => {
      setLastEvent(event);
      if (event.type === "GAME_STARTED") setPhase("running");
      if (event.type === "GAME_PAUSED") setPhase("paused");
      if (event.type === "PLAYER_DIED") setPhase("game-over");
      if (event.type === "GAME_COMPLETED") setPhase("completed");
      if (event.type === "SCORE_UPDATED") {
        setScore(event.payload?.score as number);
      }
      if (event.type === "COIN_COLLECTED") {
        setCoins(event.payload?.coins as number);
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, missionId]);

  useEffect(() => {
    if (mission) {
      setLastMission(mission.id);
      if (progress[mission.id]?.attempts === 0) {
        recordAttempt(mission.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId]);

  const handleRun = useCallback(() => {
    gameEngineService.runGame();
  }, []);

  const handlePause = useCallback(() => {
    gameEngineService.pauseGame();
  }, []);

  const handleRestart = useCallback(() => {
    gameEngineService.restartGame();
    setScore(0);
    setCoins(0);
    setBugSpotted(false);
    pilot.current.x = 20;
    pilot.current.y = 30;
    pilot.current.targetX = 20;
    pilot.current.targetY = 30;
    pilot.current.pointer = null;
    pilot.current.keys.clear();
  }, []);

  // --- Simulated gameplay input (mock engine only) --------------------------
  const handleCollectCoin = useCallback(() => {
    mockGameEngine.collectCoin();
  }, []);

  // --- Playable flight: arrow keys + cursor move the kite; touching a coin
  //     collects it through the mock engine. -------------------------------
  const kiteRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pilot = useRef({
    x: 20, // percent of stage
    y: 30,
    targetX: 20,
    targetY: 30,
    pointer: null as { x: number; y: number } | null,
    keys: new Set<string>(),
  });

  useEffect(() => {
    if (phase !== "running") return;
    const stage = stageRef.current;
    if (!stage) return;

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pilot.current.pointer = {
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      };
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        pilot.current.keys.add(e.key);
        pilot.current.pointer = null;
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => pilot.current.keys.delete(e.key);

    stage.addEventListener("pointermove", onPointerMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      stage.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [phase]);

  // Animation loop: ease toward the target and detect coin collisions.
  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const p = pilot.current;

      if (p.keys.size > 0) {
        const speed = 55 * dt; // percent per second
        if (p.keys.has("ArrowLeft")) p.targetX -= speed;
        if (p.keys.has("ArrowRight")) p.targetX += speed;
        if (p.keys.has("ArrowUp")) p.targetY -= speed;
        if (p.keys.has("ArrowDown")) p.targetY += speed;
      } else if (p.pointer) {
        p.targetX = p.pointer.x;
        p.targetY = p.pointer.y;
      }
      p.targetX = Math.max(2, Math.min(95, p.targetX));
      p.targetY = Math.max(5, Math.min(88, p.targetY));

      // Ease the kite toward the target.
      p.x += (p.targetX - p.x) * Math.min(1, dt * 6);
      p.y += (p.targetY - p.y) * Math.min(1, dt * 6);
      if (kiteRef.current) {
        kiteRef.current.style.left = `${p.x}%`;
        kiteRef.current.style.top = `${p.y}%`;
        const lean = Math.max(-12, Math.min(12, (p.targetX - p.x) * 0.6));
        kiteRef.current.style.transform = `rotate(${lean}deg)`;
      }

      // Collision with the coin (stage-relative distance in percent).
      const coinX = 78; // right-[22%] -> center ~78%
      const coinY = 38 + 5; // top-[38%] + half coin
      const dx = p.x - coinX;
      const dy = p.y - coinY;
      if (Math.sqrt(dx * dx + dy * dy) < 7) {
        handleCollectCoin();
        // Nudge the kite off the coin so the same coin isn't re-collected.
        p.targetX = 20;
        p.targetY = 30;
        p.pointer = null;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, handleCollectCoin]);

  useEffect(() => {
    // Detect the bug moment: coin collected but score stayed the same.
    if (lastEvent?.type === "COIN_COLLECTED") {
      const newScore = lastEvent.payload?.score as number;
      if (newScore === 0) setBugSpotted(true);
    }
  }, [lastEvent]);

  if (!game || !mission) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl">Mission not found</h1>
        <Link href="/games" className="btn-primary mt-4 px-5 py-2 text-sm">
          Back to Games
        </Link>
      </div>
    );
  }

  const missionProgress = progress[mission.id];
  const statusLabel =
    missionProgress?.status === "completed" ? "Completed" : "In play";

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/games/${game.id}`}
          className="btn-ghost px-3 py-2 text-sm"
          aria-label="Back to mission map"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Mission map
        </Link>
        <div className="flex-1 min-w-0">
          <p className="truncate text-xs font-bold uppercase tracking-widest text-navy/40">
            Mission {String(mission.order).padStart(2, "0")} · {game.title}
          </p>
          <h1 className="truncate text-xl sm:text-2xl">{mission.title}</h1>
        </div>
        <DifficultyBadge difficulty={mission.difficulty} />
        <MockBadge visible={process.env.NODE_ENV !== "production"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Game stage */}
        <div className="card overflow-hidden">
          <div
            ref={stageRef}
            className="relative aspect-[16/10] w-full cursor-none select-none bg-gradient-to-b from-[#E9EEFF] to-[#F7F8FC]"
            data-testid="game-stage"
          >
            {/* Sky decor */}
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute right-8 top-8 h-14 w-14 rounded-full bg-orange/80 blur-[1px]" />
              <div className="absolute left-10 top-12 h-8 w-20 rounded-full bg-white/80" />
              <div className="absolute left-24 top-20 h-6 w-14 rounded-full bg-white/60" />
              <div className="absolute bottom-0 left-0 right-0 h-24 bg-success/15" />
              <div className="absolute bottom-0 left-0 right-0 h-16 bg-success/25" />
            </div>

            {/* HUD */}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-3">
              <div className="rounded-2xl bg-navy/85 px-4 py-2 text-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                  Score
                </p>
                <p className="font-display text-2xl font-black leading-none" data-testid="game-score">
                  {score}
                </p>
              </div>
              <div className="rounded-2xl bg-white/85 px-4 py-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-navy/40">
                  Coins
                </p>
                <p className="font-display text-2xl font-black leading-none text-navy">
                  {coins}
                </p>
              </div>
            </div>

            {/* Wau character — flies with arrow keys / cursor while running */}
            <div
              ref={kiteRef}
              className="pointer-events-none absolute transition-none"
              style={{ left: "20%", top: "30%" }}
              role="img"
              aria-label="The wau kite — fly it with the arrow keys or your cursor"
              data-testid="game-kite"
            >
              <WauKite />
            </div>

            {/* Coins to collect (mock scene) */}
            {phase === "running" && (
              <div
                className="pointer-events-none absolute right-[22%] top-[38%]"
                aria-hidden="true"
                data-testid="coin-1"
              >
                <span className="block h-10 w-10 animate-float rounded-full bg-orange shadow-[0_0_0_6px_rgba(255,184,107,0.35)]" />
              </div>
            )}

            {/* Overlays */}
            {phase === "idle" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy/30 backdrop-blur-[1px]">
                <Gamepad2 size={40} className="text-white" aria-hidden="true" />
                <p className="font-display text-lg text-white">
                  Ready to fly, detective?
                </p>
                <p className="max-w-sm text-center text-sm text-white/80">
                  {mission.objective}
                </p>
                <p className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-white/90">
                  Fly with your arrow keys or mouse
                </p>
              </div>
            )}
            {phase === "paused" && (
              <div className="absolute inset-0 flex items-center justify-center bg-navy/40">
                <p className="font-display text-xl text-white">Paused</p>
              </div>
            )}
            {phase === "game-over" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-navy/50">
                <p className="font-display text-xl text-white">Oof! Try again</p>
                <button onClick={handleRestart} className="btn-primary px-4 py-2 text-sm">
                  <RotateCcw size={15} aria-hidden="true" /> Restart
                </button>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 border-t border-navy/5 p-4">
            {phase === "running" ? (
              <button onClick={handlePause} className="btn-secondary px-4 py-2 text-sm">
                <Pause size={15} aria-hidden="true" /> Pause
              </button>
            ) : (
              <button onClick={handleRun} className="btn-primary px-5 py-2 text-sm">
                <Play size={15} fill="currentColor" aria-hidden="true" />
                {phase === "idle" ? "Play" : "Resume"}
              </button>
            )}
            <button onClick={handleRestart} className="btn-secondary px-4 py-2 text-sm">
              <RotateCcw size={15} aria-hidden="true" /> Restart
            </button>
            <Link
              href={`/studio/${game.id}/${mission.id}`}
              className="btn-success ml-auto px-5 py-2 text-sm"
            >
              <Code2 size={15} aria-hidden="true" /> Open Studio
            </Link>
          </div>
        </div>

        {/* Side panel: objective + status */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-base">
              <Target size={18} className="text-primary" aria-hidden="true" />
              Mission Objective
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-navy/70">
              {mission.objective}
            </p>
            <div className="mt-4 rounded-2xl bg-navy/5 p-3 text-xs font-semibold text-navy/60">
              <p>Concept: {mission.programmingConcept}</p>
              <p className="mt-1">Status: {statusLabel}</p>
              <p className="mt-1">Attempts: {missionProgress?.attempts ?? 0}</p>
            </div>
          </div>

          {/* Bug discovery callout — appears when the score stays 0 */}
          {bugSpotted && (
            <div
              role="alert"
              className="animate-pop-in card border-2 border-orange/60 bg-orange-light p-5"
              data-testid="bug-callout"
            >
              <h2 className="flex items-center gap-2 text-base text-navy">
                <AlertTriangle size={18} className="text-orange" aria-hidden="true" />
                Something isn&apos;t right!
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-navy/70">
                You collected a coin, but your score didn&apos;t change. Can you
                find out why?
              </p>
              <Link
                href={`/studio/${game.id}/${mission.id}`}
                className="btn-primary mt-3 w-full px-4 py-2 text-sm"
              >
                <Code2 size={15} aria-hidden="true" /> Investigate the code
              </Link>
            </div>
          )}

          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-base">
              <Sparkles size={18} className="text-lavender" aria-hidden="true" />
              Game Events
            </h2>
            <p className="mt-1 text-xs font-semibold text-navy/50">
              Live feed from the game engine adapter
              {process.env.NODE_ENV !== "production" ? " (simulated)" : ""}
            </p>
            <ul
              className="mt-3 space-y-1.5 font-mono text-[11px] text-navy/70"
              data-testid="event-log"
            >
              <li className="rounded-lg bg-navy/5 px-2 py-1.5">
                {lastEvent ? `${lastEvent.type}` : "Waiting for events…"}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function WauKite() {
  return (
    <svg width="90" height="110" viewBox="0 0 90 110" aria-hidden="true">
      <path d="M45 0 L90 25 L45 100 L0 25 Z" fill="#2855E8" />
      <path d="M45 0 L90 25 L45 50 L0 25 Z" fill="#A78BFA" />
      <path d="M45 50 L90 25 M45 50 L0 25 M45 50 L45 100" stroke="#F1ECFF" strokeWidth="4" />
      <path d="M36 66 Q45 75 54 66" stroke="#FFB86B" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M45 100 L38 128 M45 100 L50 132" stroke="#191936" strokeWidth="2.5" />
    </svg>
  );
}
