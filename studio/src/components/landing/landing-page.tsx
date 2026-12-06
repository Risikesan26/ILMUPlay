"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import { motion, useReducedMotion as useFramerReducedMotion } from "framer-motion";
import {
  Play,
  ArrowRight,
  Wrench,
  Sparkles,
  Coins,
  Gamepad2,
  Bug,
  Code2,
  Puzzle,
  Zap,
  ChevronDown,
} from "lucide-react";
import { Logo, WauHeroArt, GameArt } from "@/components/artwork";
import { games, conceptLabels } from "@/lib/game-data";
import { useReducedMotion, useIsMobile } from "./hooks";
import { easeOutExpo, RiseIn, TiltCard } from "./motion-primitives";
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
        <QuestLoop />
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
            Live Demo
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
            Open Studio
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
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#FFC93C]/35 bg-[#1B2440]/80 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFC93C] shadow-lg backdrop-blur"
        >
          <Sparkles size={14} aria-hidden="true" />
          ILMUplay Studio · Interactive Debugging Platform
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: easeOutExpo }}
          className="font-display text-[2.5rem] font-black leading-[1.03] tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-7xl"
        >
          DEBUG REAL GAMES.
          <br />
          <span className="bg-gradient-to-r from-[#C4B5FD] via-[#A78BFA] to-[#7DD3FC] bg-clip-text text-transparent">
            FIX BROKEN CODE.
          </span>
          <br />
          <span className="bg-gradient-to-r from-[#FFE58F] via-[#FFB86B] to-[#F4711C] bg-clip-text text-transparent">
            LEARN BY DOING.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.35, ease: easeOutExpo }}
          className="mx-auto mt-6 max-w-xl text-base font-semibold leading-relaxed text-white/85 sm:text-lg"
        >
          ILMUplay Studio is a live debugging workspace for ages 9–15. Pair your
          console, spot broken game rules, and patch them live with{" "}
          <span className="font-extrabold text-[#7DD3FC]">Block Coding</span>,{" "}
          <span className="font-extrabold text-[#FFC93C]">JavaScript</span>, and{" "}
          <span className="font-extrabold text-[#6EE7B7]">ILMU Mentor</span>.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.55, ease: easeOutExpo }}
          className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
        >
          <Link
            href="/connect"
            className="btn-adventure group px-8 py-4 text-base sm:px-10 sm:text-lg"
            data-testid="start-adventure"
          >
            <Play size={20} fill="currentColor" aria-hidden="true" />
            LAUNCH ILMUPLAY STUDIO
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
            Try the Bug Demo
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
      className="relative overflow-hidden py-20 sm:py-24"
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
            Live Debugging Demo
          </span>
          <h2 className="mt-3 font-display text-3xl font-black text-white sm:text-5xl">
            SPOT THE BUG. PATCH IT LIVE.
          </h2>
          <p className="mx-auto mt-2.5 max-w-lg text-sm font-semibold text-white/70 sm:text-base">
            Try how ILMUplay Studio works: catch the coin, see why the score
            stays stuck at 0, then patch the code in Blocks or JavaScript.
          </p>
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
              <div className="pointer-events-none absolute right-4 top-4 max-w-[58%] rounded-2xl border border-white/15 bg-[#121636]/80 px-4 py-2.5 text-right backdrop-blur">
                <p className="text-xs font-bold leading-snug text-white/90 sm:text-sm">
                  {phase === "ready" &&
                    !collecting &&
                    "Move your mouse or arrow keys to fly into the coin!"}
                  {collecting && "Collecting..."}
                  {phase === "bug-shown" &&
                    "Whoa! You grabbed it, but Score is still 0?!"}
                  {phase === "fixed" &&
                    "Patched! Fly into the coin to test your fix!"}
                  {phase === "scored" &&
                    (score < 5
                      ? "It works! Keep flying to catch drifting coins!"
                      : score < 10
                        ? `Score ${score} — Awesome flying!`
                        : `Score ${score} — Master Wau Pilot!`)}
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
                      Reset Bug Demo
                    </button>
                  </div>
                ) : (
                  <span className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-center text-xs font-bold text-white/55">
                    {phase === "fixed"
                      ? "Now fly to the coin again →"
                      : "Fly the kite into the coin to see the bug"}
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
// SECTION 3 — 3-Step Student Quest Loop
// ---------------------------------------------------------------------------

const QUEST_STEPS = [
  {
    step: "01",
    title: "Play & Hit a Live Bug",
    desc: "Play interactive games on ILMUplay Go until a broken rule appears — inverted controls, frozen score, or missing collisions.",
    icon: Gamepad2,
    accent: "from-[#2D6BFF] to-[#6D4AFF]",
    badge: "bg-[#2D6BFF]/20 text-[#93C5FD]",
  },
  {
    step: "02",
    title: "Inspect with ILMU Mentor",
    desc: "Studio opens the exact broken function and ILMU Mentor spotlights where the bug is and why it fails.",
    icon: Bug,
    accent: "from-[#F4711C] to-[#FFC93C]",
    badge: "bg-[#F4711C]/20 text-[#FFB86B]",
  },
  {
    step: "03",
    title: "Patch in Blocks or JS",
    desc: "Fix the rule in visual Block Coding or JavaScript — ILMUplay Studio beams the live patch straight to your console.",
    icon: Puzzle,
    accent: "from-[#2BBFA3] to-[#22A06B]",
    badge: "bg-[#2BBFA3]/20 text-[#6EE7B7]",
  },
];

function QuestLoop() {
  return (
    <section
      aria-label="How ILMUplay Studio works"
      className="relative bg-[#191936] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <RiseIn className="text-center">
          <h2 className="font-display text-2xl font-black text-white sm:text-4xl">
            HOW{" "}
            <span className="text-[#FFC93C]">ILMUPLAY STUDIO</span> WORKS
          </h2>
        </RiseIn>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {QUEST_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RiseIn key={item.step} delay={idx * 0.08}>
                <TiltCard className="h-full">
                  <div className="flex h-full flex-col rounded-3xl border border-white/10 bg-[#222552]/90 p-6 shadow-[0_14px_34px_rgba(0,0,0,0.3)]">
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-white shadow-lg`}
                      >
                        <Icon size={24} aria-hidden="true" />
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 font-display text-xs font-black ${item.badge}`}
                      >
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-xl font-black text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-white/70">
                      {item.desc}
                    </p>
                  </div>
                </TiltCard>
              </RiseIn>
            );
          })}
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
      aria-label="Enter the adventure"
      className="relative overflow-hidden py-20 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#191936] via-[#212454] to-[#15193D]"
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <RiseIn className="text-center">
          <h2 className="font-display text-3xl font-black text-white sm:text-5xl">
            DEBUGGABLE{" "}
            <span className="bg-gradient-to-r from-[#C4B5FD] via-[#FFB86B] to-[#FFC93C] bg-clip-text text-transparent">
              GAME WORLDS
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm font-semibold text-white/70 sm:text-base">
            Every game in ILMUplay Studio teaches core CS debugging — Operators,
            Variables, Conditions, Loops &amp; Functions — in Blocks and JavaScript.
          </p>
        </RiseIn>

        {/* Featured playable world */}
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.75, delay: 0.1, ease: easeOutExpo }}
          className="mt-10"
        >
          <div className="group relative">
            {/* Glowing portal halo */}
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[2.5rem] bg-gradient-to-r from-[#6D4AFF]/45 via-[#F4711C]/45 to-[#2BBFA3]/45 opacity-65 blur-2xl transition-opacity duration-500 group-hover:opacity-95"
            />

            <Link
              href="/games/wau-adventure"
              className="relative block overflow-hidden rounded-[2rem] border-2 border-white/20 bg-[#1B1F47] shadow-[0_28px_70px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:-translate-y-1.5"
              data-testid="explore-game"
            >
              {/* Rich Illustrated Game Panorama */}
              <div className="relative h-64 overflow-hidden sm:h-80">
                <WauHeroArt className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1B1F47] via-[#1B1F47]/15 to-transparent"
                />

                {/* Animated floating badges */}
                <FloatingCoin
                  className="left-6 top-6"
                  reducedMotion={reducedMotion}
                />
                <FloatingCoin
                  className="right-8 top-10"
                  delay={0.7}
                  reducedMotion={reducedMotion}
                />

                {/* Mission preview chips */}
                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#121636]/90 px-4 py-2 backdrop-blur">
                    <Bug size={16} className="text-[#FFC93C]" aria-hidden="true" />
                    <span className="text-xs font-extrabold text-white sm:text-sm">
                      Module 01 · 5 Debugging Missions
                    </span>
                  </div>
                  <div className="hidden items-center gap-1.5 rounded-full bg-[#2BBFA3]/90 px-3 py-1.5 text-xs font-black text-[#121636] sm:flex">
                    <Zap size={13} fill="currentColor" aria-hidden="true" />
                    Blocks + JavaScript
                  </div>
                </div>
              </div>

              {/* Card footer */}
              <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-display text-2xl font-black text-white sm:text-3xl">
                      Wau Adventure
                    </h3>
                    <span className="rounded-full bg-[#2BBFA3]/20 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                      Featured Module
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white/65">
                    Operators · Variables · Conditions · Loops · Functions
                  </p>
                </div>
                <span className="btn-adventure px-7 py-3.5 text-sm sm:text-base">
                  OPEN MODULE →
                </span>
              </div>
            </Link>
          </div>
        </motion.div>

        {/* Coming Soon Worlds from Explore Worlds */}
        {comingSoonGames.length > 0 && (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {comingSoonGames.map((game, idx) => (
              <RiseIn key={game.id} delay={0.12 + idx * 0.08}>
                <div
                  aria-disabled="true"
                  className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#1B1F47]/90 shadow-[0_18px_45px_rgba(0,0,0,0.4)]"
                >
                  <div className="relative h-48 overflow-hidden">
                    <GameArt
                      thumbnail={game.thumbnail}
                      className="h-full w-full object-cover opacity-85"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#1B1F47] via-[#1B1F47]/25 to-transparent"
                    />
                    <span className="absolute right-4 top-4 rounded-full border border-[#FFC93C]/40 bg-[#121636]/90 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-[#FFC93C] backdrop-blur">
                      Coming Soon
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                    <div>
                      <h3 className="font-display text-xl font-black text-white sm:text-2xl">
                        {game.title}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-white/75">
                        {game.tagline}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/55">
                        {game.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        {game.concepts.map((c) => (
                          <span
                            key={c}
                            className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-bold text-[#C4B5FD]"
                          >
                            {conceptLabels[c] ?? c}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-white/40">
                        In Development
                      </span>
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
