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
import { games, conceptLabels } from "@/lib/game-data";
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
// SECTION 4 — Enter the Adventure (Portal Showcase)
// ---------------------------------------------------------------------------

function AdventurePortal({ reducedMotion }: { reducedMotion: boolean }) {
  const comingSoonGames = games.filter((g) => g.availability === "coming-soon");

  return (
    <section
      id="adventure"
      aria-label="Debuggable game worlds"
      className="relative overflow-hidden py-16 sm:py-20"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#191936] via-[#212454] to-[#15193D]"
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <RiseIn className="text-center">
          <h2 className="font-display text-3xl font-black text-white sm:text-4xl">
            GAME{" "}
            <span className="bg-gradient-to-r from-[#C4B5FD] via-[#FFB86B] to-[#FFC93C] bg-clip-text text-transparent">
              WORLDS
            </span>
          </h2>
        </RiseIn>

        {/* Featured playable world */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.65, delay: 0.08, ease: easeOutExpo }}
          className="mt-8"
        >
          <div className="group relative">
            {/* Glowing portal halo */}
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[2.5rem] bg-gradient-to-r from-[#6D4AFF]/40 via-[#F4711C]/40 to-[#2BBFA3]/40 opacity-55 blur-2xl transition-opacity duration-500 group-hover:opacity-90"
            />

            <Link
              href="/games/wau-adventure"
              className="relative block overflow-hidden rounded-[2rem] border-2 border-white/15 bg-[#1B1F47] shadow-[0_24px_60px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:-translate-y-1"
              data-testid="explore-game"
            >
              {/* Rich Illustrated Game Panorama */}
              <div className="relative h-56 overflow-hidden sm:h-72">
                <WauHeroArt className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1B1F47] via-[#1B1F47]/15 to-transparent"
                />

                <FloatingCoin
                  className="left-6 top-6"
                  reducedMotion={reducedMotion}
                />
                <FloatingCoin
                  className="right-8 top-10"
                  delay={0.7}
                  reducedMotion={reducedMotion}
                />

                <div className="absolute bottom-4 left-5 flex items-center gap-2 rounded-full bg-[#2BBFA3]/90 px-3.5 py-1 text-xs font-black text-[#121636]">
                  <Zap size={12} fill="currentColor" aria-hidden="true" />
                  Module 01 · Playable
                </div>
              </div>

              {/* Card footer */}
              <div className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h3 className="font-display text-2xl font-black text-white">
                    Wau Adventure
                  </h3>
                  <p className="mt-0.5 text-sm font-semibold text-white/60">
                    5 Missions · Blocks &amp; JavaScript
                  </p>
                </div>
                <span className="btn-adventure px-6 py-3 text-sm">
                  OPEN MODULE →
                </span>
              </div>
            </Link>
          </div>
        </motion.div>

        {/* Coming Soon Worlds */}
        {comingSoonGames.length > 0 && (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {comingSoonGames.map((game, idx) => (
              <RiseIn key={game.id} delay={0.1 + idx * 0.08}>
                <div
                  aria-disabled="true"
                  className="flex h-full flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#1B1F47]/90 shadow-[0_14px_36px_rgba(0,0,0,0.35)]"
                >
                  <div className="relative h-40 overflow-hidden">
                    <GameArt
                      thumbnail={game.thumbnail}
                      className="h-full w-full object-cover opacity-85"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#1B1F47] via-[#1B1F47]/20 to-transparent"
                    />
                    <span className="absolute right-3.5 top-3.5 rounded-full border border-[#FFC93C]/35 bg-[#121636]/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#FFC93C] backdrop-blur">
                      Soon
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                    <div>
                      <h3 className="font-display text-lg font-black text-white">
                        {game.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-white/65">
                        {game.tagline}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {game.concepts.map((c) => (
                        <span
                          key={c}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-[#C4B5FD]"
                        >
                          {conceptLabels[c] ?? c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </RiseIn>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function FloatingCoin({
  className,
  delay = 0,
  reducedMotion,
}: {
  className: string;
  delay?: number;
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      aria-hidden="true"
      className={`absolute ${className}`}
      animate={reducedMotion ? undefined : { y: [0, -10, 0], rotate: [0, 8, 0] }}
      transition={{ repeat: Infinity, duration: 2.6, delay, ease: "easeInOut" }}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#FFF7DF] bg-gradient-to-br from-[#FFE58F] to-[#F4711C] shadow-[0_6px_20px_rgba(255,201,60,0.5)]">
        <Sparkles size={16} className="text-[#FFF7DF]" />
      </div>
    </motion.div>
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
