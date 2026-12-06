"use client";

import Link from "next/link";
import { useState, useCallback, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion as useFramerReducedMotion } from "framer-motion";
import {
  Play,
  ArrowRight,
  Wrench,
  Sparkles,
  Coins,
  Bug,
  Code2,
  Puzzle,
  Zap,
  ChevronDown,
} from "lucide-react";
import { Logo, WauHeroArt, GameArt } from "@/components/artwork";
import { MentorAvatar } from "@/components/mentor-avatar";
import { games, missions, conceptLabels } from "@/lib/game-data";
import { useReducedMotion, useIsMobile } from "./hooks";
import { easeOutExpo, RiseIn } from "./motion-primitives";
import HeroWorldArt from "./hero-world-art";
import BrokenGameScene, { type DemoPhase } from "./broken-game-scene";

// ---------------------------------------------------------------------------
// ILMUplay immersive landing — enter a game, not a website.
// ---------------------------------------------------------------------------

export default function LandingPage() {
  const prefersReduced = useReducedMotion();
  const framerReduced = useFramerReducedMotion();
  const reducedMotion = prefersReduced || !!framerReduced;
  const isMobile = useIsMobile();

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#15193D] text-white">
      <LandingNav />
      <main>
        <HeroWorld reducedMotion={reducedMotion} isMobile={isMobile} />
        <BrokenGame reducedMotion={reducedMotion} />
        <QuestLoop reducedMotion={reducedMotion} />
        <AdventurePortal reducedMotion={reducedMotion} />
      </main>
      <LandingFooter />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Nav — crisp floating arcade header
// ---------------------------------------------------------------------------

function LandingNav() {
  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: easeOutExpo }}
      className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4"
    >
      <nav
        aria-label="Landing navigation"
        className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-white/15 bg-[#161B42]/75 px-4 py-2.5 shadow-[0_12px_36px_rgba(10,12,32,0.45)] backdrop-blur-md sm:px-5"
      >
        <Link href="/" aria-label="ILMUplay Studio" className="flex items-center gap-2.5">
          <Logo size={38} />
          <span className="font-display text-xl font-black tracking-tight text-white">
            ILMU<span className="text-[#FFC93C]">play</span>{" "}
            <span className="rounded-md bg-white/12 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider text-turquoise">
              Studio
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <a
            href="#broken-game"
            className="hidden rounded-full px-3.5 py-2 text-sm font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            Demo
          </a>
          <a
            href="#adventure"
            className="rounded-full px-3.5 py-2 text-sm font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            Games
          </a>
          <Link
            href="/home"
            className="btn-adventure px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
            data-testid="play-now"
          >
            <Play size={15} fill="currentColor" aria-hidden="true" />
            Studio
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}

// ---------------------------------------------------------------------------
// SECTION 1 — Immersive Illustrated Hero World
// ---------------------------------------------------------------------------

function HeroWorld({
  reducedMotion,
  isMobile,
}: {
  reducedMotion: boolean;
  isMobile?: boolean;
}) {
  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] items-center justify-center overflow-hidden pt-20 pb-16"
      aria-label="ILMUplay game world"
    >
      <HeroWorldArt reducedMotion={reducedMotion} isMobile={isMobile} />

      {/* Center readability vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,rgba(18,22,54,0.52)_0%,rgba(18,22,54,0.22)_52%,rgba(12,15,38,0.68)_100%)]"
      />

      {/* Hero Content */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05, ease: easeOutExpo }}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#FFC93C]/35 bg-[#1B2440]/80 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFC93C] shadow-lg backdrop-blur"
        >
          <Sparkles size={14} aria-hidden="true" />
          Debugging Platform · Ages 9–15
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: easeOutExpo }}
          className="font-display text-[2.75rem] font-black leading-[1.04] tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-7xl"
        >
          DEBUG GAMES.
          <br />
          <span className="bg-gradient-to-r from-[#FFE58F] via-[#FFB86B] to-[#F4711C] bg-clip-text text-transparent">
            FIX REAL CODE.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.35, ease: easeOutExpo }}
          className="mx-auto mt-5 max-w-md text-base font-semibold text-white/85 sm:text-lg"
        >
          Patch live game bugs in{" "}
          <span className="font-extrabold text-[#7DD3FC]">Blocks</span> or{" "}
          <span className="font-extrabold text-[#FFC93C]">JavaScript</span> with
          ILMU Mentor.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.55, ease: easeOutExpo }}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link
            href="/connect"
            className="btn-adventure group px-8 py-4 text-base sm:px-9 sm:text-lg"
            data-testid="start-adventure"
          >
            <Play size={20} fill="currentColor" aria-hidden="true" />
            OPEN STUDIO
            <ArrowRight
              size={20}
              className="transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>

          <a
            href="#broken-game"
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-white/20 bg-white/10 px-6 py-3.5 text-sm font-extrabold text-white backdrop-blur transition-all hover:border-white/40 hover:bg-white/15"
          >
            Try Demo
            <ChevronDown size={16} aria-hidden="true" />
          </a>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.8 }}
        className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2"
        aria-hidden="true"
      >
        <motion.div
          animate={reducedMotion ? undefined : { y: [0, 7, 0] }}
          transition={{ repeat: Infinity, duration: 1.8 }}
          className="flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-[0.28em] text-white/45"
        >
          <span>Scroll</span>
          <ChevronDown size={14} />
        </motion.div>
      </motion.div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// SECTION 2 — The Broken Game (interactive Canvas + mini code editor)
// ---------------------------------------------------------------------------

function BrokenGame({ reducedMotion }: { reducedMotion: boolean }) {
  const [phase, setPhase] = useState<DemoPhase>("ready");
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [collecting, setCollecting] = useState(false);
  const [demoMode, setDemoMode] = useState<"blocks" | "js">("blocks");

  const handleCollected = useCallback(() => {
    if (phase === "fixed" || phase === "scored") {
      setScore((prev) => {
        const next = prev + 1;
        setBestScore((best) => Math.max(best, next));
        return next;
      });
      if (phase === "fixed") setPhase("scored");
      return;
    }

    if (phase === "ready") {
      setCollecting(true);
      window.setTimeout(() => setCollecting(false), 750);
      window.setTimeout(() => {
        setPhase("bug-shown");
      }, 420);
    }
  }, [phase]);

  const handleFix = useCallback(() => {
    setPhase("fixed");
  }, []);

  const handleReset = useCallback(() => {
    setPhase("ready");
    setScore(0);
  }, []);

  const isFixed = phase === "fixed" || phase === "scored";

  return (
    <section
      id="broken-game"
      aria-label="The broken game demo"
      className="relative overflow-hidden py-16 sm:py-20"
    >
      {/* Background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#191936] via-[#212352] to-[#191936]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[6%] top-[18%] h-56 w-56 rounded-full bg-[#A78BFA]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[12%] right-[8%] h-56 w-56 rounded-full bg-[#F4711C]/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <RiseIn className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F4711C]/30 bg-[#F4711C]/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#FFB86B]">
            <Bug size={14} aria-hidden="true" />
            Live Demo
          </span>
          <h2 className="mt-3 font-display text-3xl font-black text-white sm:text-4xl">
            SPOT IT. FIX IT.
          </h2>
        </RiseIn>

        {/* Interactive Stage + Code Editor */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, delay: 0.1, ease: easeOutExpo }}
          className="mx-auto mt-9 max-w-3xl"
        >
          <div
            className="relative overflow-hidden rounded-[2rem] border-2 border-white/15 bg-[#181B40] shadow-[0_28px_70px_rgba(0,0,0,0.55)]"
            data-testid="broken-game-stage"
          >
            {/* Playable Canvas Stage */}
            <div className="relative h-72 sm:h-84">
              <BrokenGameScene
                collected={phase === "bug-shown"}
                collecting={collecting}
                pilotEnabled={phase !== "bug-shown"}
                fixed={isFixed}
                score={score}
                onCollected={handleCollected}
              />

              {/* Score HUD */}
              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#121636]/90 px-4 py-2.5 shadow-lg backdrop-blur">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFC93C]/20 text-[#FFC93C]">
                  <Coins size={18} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/55">
                    Score{bestScore > 1 ? ` · Best ${bestScore}` : ""}
                  </p>
                  <p
                    className={`font-display text-2xl font-black leading-none ${
                      phase === "scored"
                        ? "text-[#34D399]"
                        : phase === "bug-shown"
                          ? "text-[#FF6B6B]"
                          : "text-white"
                    }`}
                    data-testid="landing-demo-score"
                  >
                    {score}
                  </p>
                </div>
              </div>

              {/* Instruction / Status Chip */}
              <div className="pointer-events-none absolute right-4 top-4 max-w-[58%] rounded-2xl border border-white/15 bg-[#121636]/80 px-3.5 py-2 text-right backdrop-blur">
                <p className="text-xs font-bold leading-snug text-white/90 sm:text-sm">
                  {phase === "ready" && !collecting && "Fly into the coin"}
                  {collecting && "Collecting…"}
                  {phase === "bug-shown" && "Score stayed 0!"}
                  {phase === "fixed" && "Patched! Catch a coin"}
                  {phase === "scored" && `Working · Score ${score}`}
                </p>
              </div>
            </div>

            {/* Mini Blocks / JavaScript Editor + Fix Button */}
            <div className="flex flex-col items-stretch justify-between gap-4 border-t border-white/10 bg-[#121533] p-5 sm:flex-row sm:items-center">
              <motion.div
                animate={
                  phase === "bug-shown" && !reducedMotion
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : {}
                }
                transition={{ duration: 0.45 }}
                className={`min-w-[270px] overflow-hidden rounded-2xl border shadow-lg transition-colors ${
                  phase === "bug-shown"
                    ? "border-[#E45858]/70 bg-[#2B1628] ring-4 ring-[#E45858]/20"
                    : isFixed
                      ? "border-[#22A06B]/70 bg-[#112A24] ring-4 ring-[#22A06B]/20"
                      : "border-white/10 bg-[#1B1F47]"
                }`}
                data-testid="landing-code-card"
              >
                {/* Mode switcher header (Blocks & JavaScript side-by-side) */}
                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-3 py-2 text-[11px] font-bold">
                  <div
                    role="group"
                    aria-label="Demo editor mode"
                    className="inline-flex items-center rounded-full border border-white/15 bg-white/10 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setDemoMode("blocks")}
                      aria-pressed={demoMode === "blocks"}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                        demoMode === "blocks"
                          ? "bg-white text-[#1B1F47] shadow-xs"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      <Puzzle size={11} aria-hidden="true" />
                      Blocks
                    </button>
                    <button
                      type="button"
                      onClick={() => setDemoMode("js")}
                      aria-pressed={demoMode === "js"}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                        demoMode === "js"
                          ? "bg-white text-[#1B1F47] shadow-xs"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      <Code2 size={11} aria-hidden="true" />
                      JavaScript
                    </button>
                  </div>
                  {phase === "bug-shown" && (
                    <span className="rounded-full bg-[#E45858]/25 px-2 py-0.5 text-[10px] font-black text-[#FF8A8A]">
                      BUG FOUND
                    </span>
                  )}
                  {isFixed && (
                    <span className="rounded-full bg-[#22A06B]/25 px-2 py-0.5 text-[10px] font-black text-[#34D399]">
                      PATCHED
                    </span>
                  )}
                </div>

                {/* Editor body: Block Coding OR JavaScript */}
                {demoMode === "blocks" ? (
                  <div className="space-y-1.5 px-4 py-3.5">
                    <div className="inline-flex items-center gap-1.5 rounded-t-xl rounded-br-xl border border-white/20 bg-[#236B93] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow">
                      <Coins size={13} className="text-[#FFC93C]" aria-hidden="true" />
                      when coin collected
                    </div>
                    <div className="pl-3">
                      <div className="inline-flex items-center gap-2 rounded-xl border-2 border-white/25 bg-[#6450D2] px-3.5 py-2 font-display text-xs font-extrabold text-white shadow-md sm:text-sm">
                        <span>add</span>
                        <span
                          className={`inline-flex min-w-7 items-center justify-center rounded-lg px-2 py-0.5 font-mono text-sm font-black shadow-inner ${
                            isFixed
                              ? "bg-[#34D399] text-[#0B291E]"
                              : "bg-[#FFE4E6] text-[#BE123C]"
                          }`}
                        >
                          {isFixed ? "1" : "0"}
                        </span>
                        <span>to score</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="px-4 py-3 font-mono text-sm leading-relaxed sm:text-base">
                    <div>
                      <span className="mr-3 select-none text-white/25">1</span>
                      <span className="text-[#C4B5FD]">function</span>{" "}
                      <span className="text-[#7DD3FC]">collectCoin</span>() {"{"}
                    </div>
                    <div>
                      <span className="mr-3 select-none text-white/25">2</span>
                      &nbsp;&nbsp;score +={" "}
                      <span
                        className={`inline-block rounded px-1.5 font-black ${
                          isFixed
                            ? "bg-[#22A06B]/30 text-[#34D399]"
                            : "bg-[#E45858]/30 text-[#FF7B7B]"
                        }`}
                      >
                        {isFixed ? "1" : "0"}
                      </span>
                      ;
                    </div>
                    <div>
                      <span className="mr-3 select-none text-white/25">3</span>
                      {"}"}
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Action Control */}
              <div className="flex flex-col items-center gap-2 sm:items-end">
                {phase === "bug-shown" ? (
                  <motion.button
                    initial={{ scale: 0.92 }}
                    animate={{ scale: 1 }}
                    onClick={handleFix}
                    className="btn-adventure w-full px-7 py-3.5 text-sm sm:w-auto sm:text-base"
                    data-testid="fix-the-bug"
                  >
                    <Wrench size={18} aria-hidden="true" />
                    FIX THE BUG →
                  </motion.button>
                ) : phase === "scored" ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/40 bg-[#22A06B]/20 px-5 py-2.5 text-sm font-black text-[#34D399]">
                      <Sparkles size={16} aria-hidden="true" /> PLAYABLE · SCORE {score}
                    </span>
                    <button
                      onClick={handleReset}
                      className="cursor-pointer rounded-full px-4 py-2 text-xs font-bold text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      Reset
                    </button>
                  </div>
                ) : (
                  <span className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-center text-xs font-bold text-white/55">
                    {phase === "fixed" ? "Catch the coin →" : "Catch the coin first"}
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// SECTION 3 — Live Two-Screen Hardware ↔ Studio Debugging Loop
// ---------------------------------------------------------------------------

type LoopStage = "play" | "inspect" | "patch";

const LOOP_STAGES: {
  id: LoopStage;
  title: string;
  desc: string;
  barColor: string;
}[] = [
  {
    id: "play",
    title: "Play on ILMUplay Go",
    desc: "Hit a live bug on handheld or phone.",
    barColor: "bg-[#F4711C]",
  },
  {
    id: "inspect",
    title: "Inspect with Mentor",
    desc: "Spots the exact block and why it broke.",
    barColor: "bg-[#FFC93C]",
  },
  {
    id: "patch",
    title: "Patch over Wi-Fi",
    desc: "Edit in Blocks or JS — updates Go live.",
    barColor: "bg-[#2BBFA3]",
  },
];

const STAGE_ORDER: LoopStage[] = ["play", "inspect", "patch"];

function QuestLoop({ reducedMotion }: { reducedMotion: boolean }) {
  const [stage, setStage] = useState<LoopStage>("play");
  const [userLocked, setUserLocked] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Gently walk through Play → Inspect → Patch until the user takes control.
  useEffect(() => {
    if (reducedMotion || userLocked) return;
    const timer = window.setInterval(() => {
      setStage((prev) => {
        const idx = STAGE_ORDER.indexOf(prev);
        return STAGE_ORDER[(idx + 1) % STAGE_ORDER.length];
      });
    }, 4200);
    return () => window.clearInterval(timer);
  }, [reducedMotion, userLocked]);

  const selectStage = useCallback((next: LoopStage) => {
    setUserLocked(true);
    setStage(next);
  }, []);

  const isPlay = stage === "play";
  const isInspect = stage === "inspect";
  const isPatch = stage === "patch";

  return (
    <section
      aria-label="How ILMUplay Studio works"
      className="relative overflow-hidden border-y border-white/[0.06] bg-[#191936] py-16 sm:py-24"
    >
      {/* Subtle ambient glow behind the hardware stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[10%] top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-[#6D4AFF]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
          {/* Left column — minimalist editorial step rail */}
          <RiseIn className="lg:col-span-4">
            <h2 className="font-display text-3xl font-black leading-[1.06] tracking-tight text-white sm:text-4xl">
              CONSOLE TO
              <br />
              <span className="text-[#FFC93C]">CODE. LIVE.</span>
            </h2>

            <div
              className="mt-7 divide-y divide-white/10"
              role="tablist"
              aria-label="Live debugging workflow"
            >
              {LOOP_STAGES.map((item) => {
                const active = stage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectStage(item.id)}
                    className="group relative flex w-full cursor-pointer flex-col py-4 pl-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]/70"
                  >
                    {/* Static subtle track */}
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 left-0 top-3 w-[3px] rounded-full bg-white/10"
                    />
                    {/* Active sliding rail indicator */}
                    {active && (
                      <motion.span
                        layoutId="loop-rail-indicator"
                        transition={{ duration: 0.35, ease: easeOutExpo }}
                        aria-hidden="true"
                        className={`absolute bottom-3 left-0 top-3 w-[3px] rounded-full ${item.barColor}`}
                      />
                    )}
                    <span
                      className={`font-display text-base font-black transition-colors sm:text-lg ${
                        active
                          ? "text-white"
                          : "text-white/45 group-hover:text-white/75"
                      }`}
                    >
                      {item.title}
                    </span>
                    <span
                      className={`mt-1 text-sm leading-snug transition-colors ${
                        active ? "text-white/75" : "text-white/35"
                      }`}
                    >
                      {item.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </RiseIn>

          {/* Right column — bespoke interactive Hardware ↔ Studio tabletop */}
          <RiseIn delay={0.08} className="lg:col-span-8">
            <div
              className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-[#121533] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-6"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            >
              {/* Minimal hardware telemetry header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-white/65">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full transition-colors ${
                      isPlay
                        ? "bg-[#F4711C]"
                        : isInspect
                          ? "bg-[#FFC93C]"
                          : "bg-[#2BBFA3]"
                    }`}
                  />
                  <span>ILMUplay Go</span>
                  <span className="text-white/30">↔</span>
                  <span>Studio</span>
                </div>

                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider transition-colors ${
                    isPlay
                      ? "border-[#F4711C]/35 bg-[#F4711C]/12 text-[#FFB86B]"
                      : isInspect
                        ? "border-[#FFC93C]/35 bg-[#FFC93C]/12 text-[#FFC93C]"
                        : "border-[#2BBFA3]/40 bg-[#2BBFA3]/15 text-[#6EE7B7]"
                  }`}
                >
                  ROOM 482·910
                </span>
              </div>

              {/* Two-screen live stage */}
              <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-[184px_56px_1fr] sm:gap-1">
                {/* 1. Miniature ILMUplay Go Pocket Handheld */}
                <button
                  type="button"
                  onClick={() => selectStage("play")}
                  aria-label="Inspect ILMUplay Go console"
                  className={`mx-auto w-full max-w-[200px] cursor-pointer rounded-[1.5rem] border-2 bg-gradient-to-b from-[#232859] to-[#171B3F] p-3 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]/70 sm:max-w-none ${
                    isPlay
                      ? "border-[#F4711C]/75 shadow-[0_0_28px_rgba(244,113,28,0.22)]"
                      : isPatch
                        ? "border-[#2BBFA3]/75 shadow-[0_0_28px_rgba(43,191,163,0.24)]"
                        : "border-white/12 opacity-85 hover:opacity-100"
                  }`}
                >
                  {/* Top console detail: speaker dots + status LED */}
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="font-display text-[8px] font-black uppercase tracking-[0.26em] text-white/35">
                      ILMUplay Go
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-1 w-1 rounded-full bg-white/20" />
                      <span className="h-1 w-1 rounded-full bg-white/20" />
                      <span
                        className={`h-1.5 w-1.5 rounded-full transition-colors ${
                          isPlay
                            ? "bg-[#F4711C]"
                            : isPatch
                              ? "bg-[#34D399]"
                              : "bg-[#FFC93C]"
                        }`}
                      />
                    </span>
                  </div>

                  {/* Embedded Mini LCD Screen */}
                  <div className="overflow-hidden rounded-xl border border-white/12 bg-[#0B0E24]">
                    <svg
                      viewBox="0 0 156 84"
                      className="block h-[84px] w-full"
                      role="img"
                      aria-label={
                        isPatch
                          ? "Wau kite catching a coin and adding 1 to score"
                          : "Wau kite hitting a coin with score stuck at 0"
                      }
                    >
                      {/* Sky backdrop + subtle stars */}
                      <rect width="156" height="84" fill="#101538" />
                      <circle cx="20" cy="15" r="1" fill="#FFFFFF" opacity="0.4" />
                      <circle cx="62" cy="12" r="1.2" fill="#FFC93C" opacity="0.5" />
                      <circle cx="132" cy="18" r="1" fill="#FFFFFF" opacity="0.35" />
                      {/* Rolling ground */}
                      <path
                        d="M0 70 Q42 60 84 68 T156 64 V84 H0 Z"
                        fill="#1E285E"
                      />

                      {/* Mini Wau kite */}
                      <g transform={isPatch ? "translate(48 28)" : "translate(38 30)"}>
                        <path d="M18 0 L34 11 L18 32 L2 11 Z" fill="#6D4AFF" />
                        <path d="M18 0 L34 11 L18 17 L2 11 Z" fill="#F4711C" />
                        <path
                          d="M18 0 V32 M2 11 H34"
                          stroke="#FFF7DF"
                          strokeWidth="1.2"
                          opacity="0.85"
                        />
                        <circle cx="18" cy="13" r="2" fill="#FFC93C" />
                      </g>

                      {/* Gold coin + status burst */}
                      <g transform="translate(110 44)">
                        {isPlay && (
                          <circle
                            cx="0"
                            cy="0"
                            r="13"
                            fill="none"
                            stroke="#FF6B6B"
                            strokeWidth="1.5"
                            strokeDasharray="3 3"
                          />
                        )}
                        {isPatch && (
                          <circle
                            cx="0"
                            cy="0"
                            r="14"
                            fill="none"
                            stroke="#34D399"
                            strokeWidth="1.8"
                            opacity="0.9"
                          />
                        )}
                        <circle cx="0" cy="0" r="8" fill="#FFC93C" />
                        <circle cx="0" cy="0" r="4.5" fill="#FFE58F" />
                      </g>

                      {/* In-game micro badge */}
                      {isPlay && (
                        <g transform="translate(94 7)">
                          <rect
                            width="54"
                            height="15"
                            rx="7.5"
                            fill="#E45858"
                            fillOpacity="0.25"
                            stroke="#FF7B7B"
                            strokeWidth="1"
                          />
                          <text
                            x="27"
                            y="10.5"
                            textAnchor="middle"
                            fill="#FF9E9E"
                            fontSize="8"
                            fontWeight="800"
                            fontFamily="monospace"
                          >
                            +0 BUG
                          </text>
                        </g>
                      )}
                      {isInspect && (
                        <g transform="translate(96 7)">
                          <rect
                            width="52"
                            height="15"
                            rx="7.5"
                            fill="#FFC93C"
                            fillOpacity="0.16"
                            stroke="#FFC93C"
                            strokeOpacity="0.55"
                            strokeWidth="1"
                          />
                          <text
                            x="26"
                            y="10.5"
                            textAnchor="middle"
                            fill="#FFC93C"
                            fontSize="8"
                            fontWeight="800"
                            fontFamily="monospace"
                          >
                            PAUSED
                          </text>
                        </g>
                      )}
                      {isPatch && (
                        <g transform="translate(94 7)">
                          <rect
                            width="54"
                            height="15"
                            rx="7.5"
                            fill="#22A06B"
                            fillOpacity="0.28"
                            stroke="#34D399"
                            strokeWidth="1"
                          />
                          <text
                            x="27"
                            y="10.5"
                            textAnchor="middle"
                            fill="#6EE7B7"
                            fontSize="8"
                            fontWeight="800"
                            fontFamily="monospace"
                          >
                            +1 FIXED
                          </text>
                        </g>
                      )}
                    </svg>

                    {/* LCD Score bar */}
                    <div className="flex items-center justify-between border-t border-white/10 bg-[#080B1D] px-2.5 py-1 font-mono text-[10px] font-bold">
                      <span className="text-white/45">SCORE</span>
                      <span
                        className={
                          isPatch
                            ? "text-[#34D399]"
                            : isPlay
                              ? "text-[#FF7B7B]"
                              : "text-white/60"
                        }
                      >
                        {isPatch ? "1" : "0"}
                      </span>
                    </div>
                  </div>

                  {/* Tactile Handheld Controls (D-pad + A/B) */}
                  <div className="mt-3 flex items-center justify-between px-1.5">
                    {/* Recessed D-pad */}
                    <div
                      aria-hidden="true"
                      className="relative h-9 w-9"
                    >
                      <span className="absolute left-3 top-0 h-9 w-3 rounded-[3px] border border-white/10 bg-[#101433]" />
                      <span className="absolute left-0 top-3 h-3 w-9 rounded-[3px] border border-white/10 bg-[#101433]" />
                      <span className="absolute left-3.5 top-3.5 h-2 w-2 rounded-full bg-white/10" />
                    </div>

                    {/* Menu micro pills */}
                    <div aria-hidden="true" className="flex gap-1.5 pt-3">
                      <span className="h-1 w-3.5 -rotate-12 rounded-full bg-white/20" />
                      <span className="h-1 w-3.5 -rotate-12 rounded-full bg-white/20" />
                    </div>

                    {/* Angled B / A tactile buttons */}
                    <div aria-hidden="true" className="flex items-center gap-1.5">
                      <span className="mt-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#FFC93C] text-[8px] font-black text-[#15193D] shadow-[0_2px_0_#B47B00]">
                        B
                      </span>
                      <span className="-mt-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#F4711C] text-[8px] font-black text-white shadow-[0_2px_0_#A13E05]">
                        A
                      </span>
                    </div>
                  </div>
                </button>

                {/* 2. Wireless Signal Bridge */}
                <div className="flex items-center justify-center" aria-hidden="true">
                  {/* Desktop horizontal wireless link */}
                  <div className="hidden w-full flex-col items-center gap-1.5 sm:flex">
                    <div className="relative h-6 w-full">
                      <svg
                        viewBox="0 0 56 24"
                        className="h-6 w-full overflow-visible"
                      >
                        <line
                          x1="2"
                          y1="12"
                          x2="54"
                          y2="12"
                          stroke={
                            isPatch
                              ? "#2BBFA3"
                              : isInspect
                                ? "#FFC93C"
                                : "#F4711C"
                          }
                          strokeOpacity="0.45"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                        />
                        {!reducedMotion && (
                          <motion.circle
                            key={stage}
                            cy="12"
                            r="3.5"
                            fill={
                              isPatch
                                ? "#34D399"
                                : isInspect
                                  ? "#FFC93C"
                                  : "#FF9B71"
                            }
                            initial={{ cx: isPatch ? 50 : 6 }}
                            animate={{
                              cx: isPatch
                                ? [50, 6]
                                : isInspect
                                  ? [12, 44, 12]
                                  : [6, 50],
                            }}
                            transition={{
                              repeat: Infinity,
                              duration: isInspect ? 2.2 : 1.35,
                              ease: "easeInOut",
                            }}
                          />
                        )}
                      </svg>
                    </div>
                    <span
                      className={`font-mono text-[9px] font-bold uppercase tracking-widest ${
                        isPatch
                          ? "text-[#6EE7B7]"
                          : isInspect
                            ? "text-[#FFC93C]"
                            : "text-[#FFB86B]"
                      }`}
                    >
                      {isPlay ? "BUG →" : isInspect ? "SYNC" : "← LIVE"}
                    </span>
                  </div>

                  {/* Mobile vertical connector */}
                  <div className="flex items-center gap-2 sm:hidden">
                    <span className="h-px w-8 bg-white/15" />
                    <span
                      className={`font-mono text-[10px] font-bold uppercase tracking-widest ${
                        isPatch
                          ? "text-[#6EE7B7]"
                          : isInspect
                            ? "text-[#FFC93C]"
                            : "text-[#FFB86B]"
                      }`}
                    >
                      {isPlay
                        ? "Bug sent ↓"
                        : isInspect
                          ? "Synced ↕"
                          : "Patch beamed ↑"}
                    </span>
                    <span className="h-px w-8 bg-white/15" />
                  </div>
                </div>

                {/* 3. Miniature ILMUplay Studio Editor + Live Mentor */}
                <div
                  className={`overflow-hidden rounded-2xl border bg-[#191D42] transition-all duration-300 ${
                    isInspect
                      ? "border-[#FFC93C]/60 shadow-[0_0_28px_rgba(255,201,60,0.14)]"
                      : isPatch
                        ? "border-[#2BBFA3]/65 shadow-[0_0_28px_rgba(43,191,163,0.18)]"
                        : "border-white/12"
                  }`}
                >
                  {/* Clean Studio Header Bar */}
                  <div className="flex items-center justify-between border-b border-white/10 bg-[#141838] px-3.5 py-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-4.5 w-4.5 items-center justify-center rounded-md bg-[#6450D2] text-white"
                      >
                        <Puzzle size={10} />
                      </span>
                      <span className="font-mono text-[11px] font-bold text-white/80">
                        mission-02
                      </span>
                      <span className="hidden text-[10px] font-semibold text-white/35 sm:inline">
                        Blocks · JS
                      </span>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                        isPatch
                          ? "bg-[#22A06B]/25 text-[#6EE7B7]"
                          : isInspect
                            ? "bg-[#FFC93C]/20 text-[#FFC93C]"
                            : "bg-[#E45858]/20 text-[#FF9E9E]"
                      }`}
                    >
                      {isPatch ? "Patched" : isInspect ? "Spotlight" : "Bug #2"}
                    </span>
                  </div>

                  {/* Blockly Workspace Preview */}
                  <div className="p-3.5 sm:p-4">
                    <div className="space-y-1.5">
                      {/* Event hat block */}
                      <div className="inline-flex items-center gap-1.5 rounded-t-xl rounded-br-xl border border-white/15 bg-[#236B93] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-sm">
                        <Coins size={12} className="text-[#FFC93C]" aria-hidden="true" />
                        when coin collected
                      </div>

                      {/* Action block with live interactive editable value pill */}
                      <div className="flex flex-wrap items-center gap-2 pl-3">
                        <div
                          className={`inline-flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-md transition-all sm:text-[13px] ${
                            isInspect
                              ? "border-[#FFC93C] bg-[#6450D2] shadow-[0_0_20px_rgba(255,201,60,0.32)]"
                              : isPatch
                                ? "border-[#34D399]/75 bg-[#1F6E5D]"
                                : "border-white/20 bg-[#6450D2]"
                          }`}
                        >
                          <span>change score by</span>
                          <button
                            type="button"
                            onClick={() => selectStage(isPatch ? "play" : "patch")}
                            aria-label={
                              isPatch
                                ? "Reset value to 0"
                                : "Patch value from 0 to 1"
                            }
                            className={`inline-flex min-w-7 cursor-pointer items-center justify-center rounded-lg px-2 py-0.5 font-mono text-sm font-black transition-all ${
                              isPatch
                                ? "bg-[#34D399] text-[#09291E]"
                                : isInspect
                                  ? "bg-white text-[#BE123C] ring-2 ring-[#FFC93C]"
                                  : "bg-[#FFE4E6] text-[#BE123C]"
                            }`}
                          >
                            {isPatch ? "1" : "0"}
                          </button>
                        </div>

                        {isInspect && (
                          <span className="inline-flex items-center rounded-full bg-[#FFC93C] px-2.5 py-0.5 font-display text-[10px] font-black text-[#15193D] shadow-sm">
                            ← Edit here
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Fixed-height Mentor / Status Dock (zero layout jump) */}
                  <div className="flex min-h-[78px] items-center border-t border-white/10 bg-[#141838]/90 px-3.5 py-2.5">
                    <AnimatePresence mode="wait">
                      {isPlay ? (
                        <motion.div
                          key="dock-play"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2 }}
                          className="flex w-full items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-white/90">
                              Bug snapshot received
                            </p>
                            <p className="text-[11px] font-medium text-white/50">
                              Paused on Go · Ready to inspect
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectStage("inspect")}
                            className="shrink-0 cursor-pointer rounded-full border border-[#FFC93C]/35 bg-[#FFC93C]/12 px-3 py-1 text-[11px] font-extrabold text-[#FFC93C] transition-colors hover:bg-[#FFC93C]/22"
                          >
                            Ask Mentor →
                          </button>
                        </motion.div>
                      ) : (
                        <motion.div
                          key={isPatch ? "dock-patch" : "dock-inspect"}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2 }}
                          className="flex w-full items-center gap-3"
                        >
                          <div className="flex h-[52px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-[#1D224D]">
                            {mounted && (
                              <MentorAvatar
                                emotion={isPatch ? "celebrate" : "explaining"}
                                gesture={isPatch ? "cheer" : "pointing"}
                                size={44}
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/45">
                              ILMU Mentor
                            </p>
                            <p
                              className={`text-xs font-bold leading-snug ${
                                isPatch ? "text-[#6EE7B7]" : "text-white/90"
                              }`}
                            >
                              {isPatch
                                ? "Beamed to Go! Coins now add +1."
                                : "0 adds nothing — set it to 1."}
                            </p>
                          </div>
                          {isInspect && (
                            <button
                              type="button"
                              onClick={() => selectStage("patch")}
                              className="shrink-0 cursor-pointer rounded-full bg-[#2BBFA3] px-3 py-1 text-[11px] font-black text-[#0B2320] transition-transform hover:scale-105"
                            >
                              Patch →
                            </button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </RiseIn>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// SECTION 4 — Interactive Animated Game Cartridge Shelf
// ---------------------------------------------------------------------------

const WORLD_THEMES: Record<
  string,
  {
    slot: string;
    shortTitle: string;
    accentBorder: string;
    glowBg: string;
    dotColor: string;
    moteColor: string;
    motes: { left: string; top: string; size: number; dx: number; dy: number; duration: number; delay: number }[];
  }
> = {
  "wau-adventure": {
    slot: "01",
    shortTitle: "Wau Adventure",
    accentBorder: "border-[#FFC93C]/55 shadow-[0_24px_64px_rgba(255,201,60,0.16)]",
    glowBg:
      "bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,201,60,0.14),rgba(43,191,163,0.08)_50%,transparent_75%)]",
    dotColor: "bg-[#34D399]",
    moteColor: "bg-[#FFE58F] shadow-[0_0_12px_#FFC93C]",
    motes: [
      { left: "16%", top: "24%", size: 7, dx: 18, dy: -16, duration: 4.2, delay: 0 },
      { left: "44%", top: "18%", size: 5, dx: -14, dy: -20, duration: 4.9, delay: 0.6 },
      { left: "72%", top: "30%", size: 8, dx: 14, dy: -14, duration: 3.8, delay: 1.1 },
      { left: "84%", top: "48%", size: 5, dx: -16, dy: -18, duration: 4.6, delay: 0.3 },
      { left: "28%", top: "46%", size: 6, dx: 12, dy: -15, duration: 5.1, delay: 1.4 },
    ],
  },
  "rimba-explorer": {
    slot: "02",
    shortTitle: "Rimba Explorer",
    accentBorder: "border-[#2BBFA3]/55 shadow-[0_24px_64px_rgba(43,191,163,0.18)]",
    glowBg:
      "bg-[radial-gradient(ellipse_at_50%_50%,rgba(43,191,163,0.18),rgba(255,201,60,0.06)_50%,transparent_75%)]",
    dotColor: "bg-[#FFC93C]",
    moteColor: "bg-[#6EE7B7] shadow-[0_0_14px_#2BBFA3]",
    motes: [
      { left: "18%", top: "54%", size: 6, dx: 10, dy: -28, duration: 4.6, delay: 0 },
      { left: "38%", top: "42%", size: 5, dx: -12, dy: -24, duration: 5.2, delay: 0.7 },
      { left: "62%", top: "48%", size: 7, dx: 14, dy: -30, duration: 4.0, delay: 1.2 },
      { left: "80%", top: "36%", size: 5, dx: -10, dy: -22, duration: 4.8, delay: 0.4 },
      { left: "50%", top: "24%", size: 6, dx: 8, dy: -18, duration: 5.5, delay: 1.6 },
    ],
  },
  "penang-heritage-trail": {
    slot: "03",
    shortTitle: "Penang Trail",
    accentBorder: "border-[#F4711C]/55 shadow-[0_24px_64px_rgba(244,113,28,0.18)]",
    glowBg:
      "bg-[radial-gradient(ellipse_at_50%_50%,rgba(244,113,28,0.18),rgba(255,201,60,0.08)_50%,transparent_75%)]",
    dotColor: "bg-[#FFB86B]",
    moteColor: "bg-[#FFB86B] shadow-[0_0_12px_#F4711C]",
    motes: [
      { left: "20%", top: "34%", size: 6, dx: 12, dy: -18, duration: 4.5, delay: 0.2 },
      { left: "48%", top: "22%", size: 7, dx: -10, dy: -16, duration: 4.0, delay: 0.8 },
      { left: "70%", top: "38%", size: 5, dx: 14, dy: -20, duration: 4.8, delay: 0.1 },
      { left: "85%", top: "26%", size: 6, dx: -12, dy: -14, duration: 5.2, delay: 1.0 },
      { left: "32%", top: "50%", size: 5, dx: 10, dy: -16, duration: 4.3, delay: 1.5 },
    ],
  },
};

const WAU_MISSIONS = missions.filter((m) => m.gameId === "wau-adventure");

function AdventurePortal({ reducedMotion }: { reducedMotion: boolean }) {
  const [activeId, setActiveId] = useState<string>(games[0]?.id ?? "wau-adventure");
  const [missionIdx, setMissionIdx] = useState(0);

  const activeIndex = Math.max(
    0,
    games.findIndex((g) => g.id === activeId),
  );
  const activeTheme = WORLD_THEMES[activeId] ?? WORLD_THEMES["wau-adventure"];

  // Gently cycle through Wau Adventure's 5 real debuggable missions.
  useEffect(() => {
    if (reducedMotion || activeId !== "wau-adventure" || WAU_MISSIONS.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setMissionIdx((prev) => (prev + 1) % WAU_MISSIONS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [reducedMotion, activeId]);

  const currentMission = WAU_MISSIONS[missionIdx] ?? WAU_MISSIONS[0];

  return (
    <section
      id="adventure"
      aria-label="Debuggable game worlds"
      className="relative overflow-hidden py-16 sm:py-24"
    >
      {/* Base backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#191936] via-[#1B1F47] to-[#15193D]"
      />
      {/* Dynamic world-tinted ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-[380px] max-w-4xl -translate-y-1/2 rounded-full blur-3xl transition-all duration-700 ${activeTheme.glowBg}`}
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        {/* Asymmetric editorial header */}
        <RiseIn className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
              GAME{" "}
              <span className="bg-gradient-to-r from-[#FFE58F] via-[#FFB86B] to-[#F4711C] bg-clip-text text-transparent">
                WORLDS
              </span>
            </h2>
            <p className="mt-1.5 text-sm font-medium text-white/55">
              Select a cartridge to inspect its world, bugs, and coding skills.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="hidden items-center gap-3 font-mono text-xs font-bold tracking-[0.22em] text-white/40 sm:flex"
          >
            <span className="text-[#FFC93C]">
              0{activeIndex + 1}
            </span>
            <span className="h-px w-8 bg-white/15" />
            <span>0{games.length}</span>
          </div>
        </RiseIn>

        {/* Kinetic Expanding Game Cartridge Shelf */}
        <div
          className="mt-8 flex flex-col gap-3 md:h-[420px] md:flex-row md:gap-3.5"
          role="region"
          aria-label="Interactive game world cartridge shelf"
        >
          {games.map((game) => {
            const isActive = game.id === activeId;
            const isPlayable = game.availability === "available";
            const theme = WORLD_THEMES[game.id] ?? WORLD_THEMES["wau-adventure"];

            return (
              <div
                key={game.id}
                className={`group relative overflow-hidden rounded-[1.85rem] border-2 bg-[#161A3E] transition-[height,flex-grow,border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? `h-[380px] md:h-full md:flex-[3.4] ${theme.accentBorder}`
                    : "h-[76px] border-white/12 hover:border-white/30 md:h-full md:flex-[1] md:hover:-translate-y-1.5"
                }`}
              >
                {/* Molded Cartridge Top Grip Ridges */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-2.5 z-30 flex -translate-x-1/2 flex-col items-center gap-[3px] opacity-60"
                >
                  <span className="h-[2px] w-10 rounded-full bg-white/35" />
                  <span className="h-[2px] w-7 rounded-full bg-white/20" />
                </div>

                {/* Illustrated Artwork Layer with Gentle Ken Burns Breathing */}
                <motion.div
                  aria-hidden="true"
                  className="absolute inset-0"
                  animate={
                    isActive && !reducedMotion
                      ? { scale: [1.01, 1.055, 1.01], x: [0, -8, 0] }
                      : { scale: 1, x: 0 }
                  }
                  transition={
                    isActive && !reducedMotion
                      ? { repeat: Infinity, duration: 14, ease: "easeInOut" }
                      : { duration: 0.45 }
                  }
                >
                  {game.thumbnail === "wau" ? (
                    <WauHeroArt
                      preserveAspectRatio="xMidYMid slice"
                      className={`h-full w-full transition-opacity duration-500 ${
                        isActive
                          ? "opacity-100"
                          : "opacity-60 group-hover:opacity-85"
                      }`}
                    />
                  ) : (
                    <GameArt
                      thumbnail={game.thumbnail}
                      preserveAspectRatio="xMidYMid slice"
                      className={`h-full w-full transition-opacity duration-500 ${
                        isActive
                          ? "opacity-100"
                          : "opacity-55 group-hover:opacity-80"
                      }`}
                    />
                  )}
                </motion.div>

                {/* Atmospheric Depth Scrim (keeps upper sky crisp & vivid, grounds bottom text) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                    isActive
                      ? "bg-[linear-gradient(to_top,#0F1230_0%,rgba(16,20,50,0.88)_34%,rgba(16,20,50,0.28)_62%,rgba(16,20,50,0.06)_100%)]"
                      : "bg-gradient-to-r from-[#111535]/90 via-[#121638]/65 to-[#121638]/35 md:bg-[linear-gradient(to_top,#0F1230_0%,rgba(16,20,50,0.72)_38%,rgba(16,20,50,0.22)_72%,rgba(16,20,50,0.45)_100%)]"
                  }`}
                />

                {/* Holographic Sheen Sweep when Cartridge Snaps Active */}
                {isActive && !reducedMotion && (
                  <motion.div
                    key={`sheen-${game.id}`}
                    aria-hidden="true"
                    initial={{ x: "-130%", opacity: 0.55 }}
                    animate={{ x: "180%", opacity: 0 }}
                    transition={{ duration: 0.95, ease: easeOutExpo }}
                    className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  />
                )}

                {/* Per-World Living Ambient Particles (Active Cartridge Only) */}
                {isActive && !reducedMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
                  >
                    {theme.motes.map((mote, idx) => (
                      <motion.span
                        key={idx}
                        style={{
                          left: mote.left,
                          top: mote.top,
                          width: mote.size,
                          height: mote.size,
                        }}
                        className={`absolute rounded-full ${theme.moteColor}`}
                        animate={{
                          x: [0, mote.dx, 0],
                          y: [0, mote.dy, 0],
                          opacity: [0.25, 0.95, 0.25],
                          scale: [0.8, 1.25, 0.8],
                        }}
                        transition={{
                          repeat: Infinity,
                          duration: mote.duration,
                          delay: mote.delay,
                          ease: "easeInOut",
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* ACTIVE EXPANDED CARTRIDGE VIEW */}
                {isActive ? (
                  <motion.div
                    key={`active-${game.id}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: easeOutExpo }}
                    className="relative z-20 flex h-full flex-col justify-between p-5 pt-7 sm:p-6 sm:pt-8"
                  >
                    {/* Top HUD Strip: Cartridge Code + Live Bug Ticker */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#121533]/80 px-3 py-1 backdrop-blur-md">
                        <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-white/55">
                          CART {theme.slot}
                        </span>
                        <span className="h-3 w-px bg-white/15" />
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-white">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${theme.dotColor} ${
                              isPlayable && !reducedMotion ? "animate-pulse" : ""
                            }`}
                          />
                          {isPlayable ? "Playable" : "Coming Soon"}
                        </span>
                      </div>

                      {/* Live Animated 5-Mission Bug Ticker on Wau Adventure */}
                      {isPlayable && currentMission && (
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#121533]/85 px-3 py-1 backdrop-blur-md sm:gap-2.5 sm:px-3.5 sm:py-1.5">
                          <Bug size={12} className="shrink-0 text-[#FFB86B]" aria-hidden="true" />
                          <div className="h-4 w-[135px] overflow-hidden sm:w-[178px]">
                            <AnimatePresence mode="wait">
                              <motion.p
                                key={currentMission.id}
                                initial={{ y: 12, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                exit={{ y: -12, opacity: 0 }}
                                transition={{ duration: 0.28, ease: easeOutExpo }}
                                className="truncate font-mono text-[10px] font-bold text-white/95 sm:text-[11px]"
                              >
                                <span className="text-[#FFC93C]">
                                  0{currentMission.order}
                                </span>{" "}
                                {currentMission.title}
                              </motion.p>
                            </AnimatePresence>
                          </div>
                          <div className="hidden items-center gap-1 sm:flex" role="group" aria-label="Mission previews">
                            {WAU_MISSIONS.map((m, idx) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setMissionIdx(idx)}
                                aria-label={`Preview mission ${m.order}: ${m.title}`}
                                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                                  idx === missionIdx
                                    ? "w-3.5 bg-[#FFC93C]"
                                    : "w-1.5 bg-white/25 hover:bg-white/50"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Bottom World Identity + Action Row */}
                    <div>
                      <h3 className="font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                        {game.title}
                      </h3>
                      <p className="mt-1 max-w-md text-xs font-medium leading-relaxed text-white/80 sm:text-sm">
                        {game.tagline}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        {/* Coding concept pills */}
                        <div className="flex flex-wrap gap-1.5">
                          {game.concepts.slice(0, 4).map((c) => (
                            <span
                              key={c}
                              className="rounded-full border border-white/15 bg-[#121533]/75 px-2.5 py-1 text-[11px] font-bold text-[#C4B5FD] backdrop-blur-sm"
                            >
                              {conceptLabels[c] ?? c}
                            </span>
                          ))}
                        </div>

                        {isPlayable ? (
                          <Link
                            href={`/games/${game.id}`}
                            className="btn-adventure group/cta px-5 py-2.5 text-xs sm:px-6 sm:py-3 sm:text-sm"
                            data-testid="explore-game"
                          >
                            <Zap size={14} fill="currentColor" aria-hidden="true" />
                            OPEN MODULE
                            <ArrowRight
                              size={15}
                              className="transition-transform group-hover/cta:translate-x-1"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveId("wau-adventure")}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-[#121533]/80 px-4 py-2 text-xs font-extrabold text-white/85 backdrop-blur-md transition-colors hover:border-[#FFC93C]/50 hover:text-[#FFC93C]"
                          >
                            Play Wau first
                            <ArrowRight size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  /* COLLAPSED CLICKABLE CARTRIDGE SLOT */
                  <button
                    type="button"
                    onClick={() => setActiveId(game.id)}
                    aria-expanded="false"
                    aria-label={`Select ${game.title} cartridge`}
                    className="relative z-20 flex h-full w-full cursor-pointer items-center justify-between px-5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]/70 md:flex-col md:items-start md:justify-between md:p-5 md:pt-8"
                  >
                    {/* Slot code + status dot */}
                    <div className="flex items-center gap-2.5 md:w-full md:justify-between">
                      <span className="font-mono text-xs font-bold tracking-[0.2em] text-white/55 transition-colors group-hover:text-white/90">
                        {theme.slot}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${theme.dotColor}`}
                        aria-hidden="true"
                      />
                    </div>

                    {/* Cartridge label */}
                    <div className="flex flex-1 items-center justify-between gap-3 pl-4 md:w-full md:flex-initial md:flex-col md:items-start md:gap-1.5 md:pl-0">
                      <h3 className="font-display text-base font-black leading-tight text-white/90 transition-colors group-hover:text-white md:text-lg">
                        {theme.shortTitle}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/50 transition-colors group-hover:text-[#FFC93C]">
                        <span>{isPlayable ? "Playable" : "Soon"}</span>
                        <ArrowRight
                          size={12}
                          className="transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

function LandingFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#121533] py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2.5">
          <Logo size={28} />
          <span className="font-display text-sm font-black text-white">
            ILMU<span className="text-[#FFC93C]">play</span> Studio
          </span>
          <span className="text-xs font-medium text-white/45">
            · Interactive Debugging Platform
          </span>
        </div>
        <Link
          href="/connect"
          className="text-xs font-extrabold text-[#C4B5FD] transition-colors hover:text-white"
        >
          Connect ILMUplay Go →
        </Link>
      </div>
    </footer>
  );
}
