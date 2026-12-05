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
  Zap,
  ChevronDown,
  Puzzle,
  Radio,
  Trophy,
} from "lucide-react";
import { Logo, WauHeroArt, GameArt, StudentAvatar } from "@/components/artwork";
import { MentorAvatar } from "@/components/mentor-avatar";
import { ConceptPowerCard, CONCEPT_CARDS } from "@/components/concept-power-cards";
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
        <SuperpowerDeckSection />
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
        <Link href="/" aria-label="ILMUplay" className="flex items-center gap-2.5">
          <Logo size={38} />
          <span className="font-display text-xl font-black tracking-tight text-white">
            ILMU<span className="text-[#FFC93C]">play</span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <a
            href="#broken-game"
            className="hidden rounded-full px-3.5 py-2 text-sm font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            Try Demo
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
            Play Now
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
          For Young Coders Aged 9–15
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: easeOutExpo }}
          className="font-display text-[2.5rem] font-black leading-[1.03] tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-7xl"
        >
          PLAY THE GAME.
          <br />
          <span className="bg-gradient-to-r from-[#C4B5FD] via-[#A78BFA] to-[#7DD3FC] bg-clip-text text-transparent">
            BREAK THE RULES.
          </span>
          <br />
          <span className="bg-gradient-to-r from-[#FFE58F] via-[#FFB86B] to-[#F4711C] bg-clip-text text-transparent">
            FIX THE BUGS.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.35, ease: easeOutExpo }}
          className="mx-auto mt-6 max-w-xl text-base font-semibold leading-relaxed text-white/85 sm:text-lg"
        >
          Your game is broken on purpose! Play on your{" "}
          <span className="font-extrabold text-[#6EE7B7]">ILMUplay Go console</span>,
          snap colorful code blocks with a talking AI mentor, and beam real fixes
          wirelessly — <span className="font-extrabold text-[#FFC93C]">YOU</span>{" "}
          build the working game bug by bug.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.55, ease: easeOutExpo }}
          className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
        >
          <Link
            href="/connect"
            className="btn-adventure group px-8 py-4 text-base sm:px-10 sm:text-lg"
            data-testid="start-adventure"
          >
            <Play size={20} fill="currentColor" aria-hidden="true" />
            START YOUR ADVENTURE
            <ArrowRight
              size={20}
              className="transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>

          <a
            href="#broken-game"
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-white/25 bg-white/10 px-6 py-3.5 text-sm font-extrabold text-white backdrop-blur transition-all hover:border-[#FFC93C]/60 hover:bg-white/15"
          >
            <Bug size={16} className="text-[#FFC93C]" aria-hidden="true" />
            Try Fixing a Live Bug
            <ChevronDown size={16} aria-hidden="true" />
          </a>
        </motion.div>

        {/* Playful Feature Hook Pills + Hero Squad */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.72, ease: easeOutExpo }}
          className="mt-8 flex flex-wrap items-center justify-center gap-2.5"
        >
          {[
            { icon: Radio, text: "Wireless Console Link", color: "text-[#6EE7B7]" },
            { icon: Puzzle, text: "Block-First + Real JS", color: "text-[#C4B5FD]" },
            { icon: Sparkles, text: "Talking AI Mentor", color: "text-[#FFC93C]" },
            { icon: Trophy, text: "5 Collectible Power Cards", color: "text-[#FFB86B]" },
          ].map(({ icon: Icon, text, color }) => (
            <span
              key={text}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#121636]/75 px-3.5 py-1.5 text-xs font-extrabold text-white/90 backdrop-blur"
            >
              <Icon size={13} className={color} aria-hidden="true" />
              {text}
            </span>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="mt-5 flex items-center justify-center gap-2 text-xs font-bold text-white/65"
        >
          <div className="flex -space-x-2">
            {["fox", "tiger", "cat", "owl", "panda"].map((a) => (
              <StudentAvatar key={a} avatar={a} size={28} />
            ))}
          </div>
          <span>Pick your hero avatar &amp; squash 5 real game bugs</span>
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
  const [collecting, setCollecting] = useState(false);

  const handleCollected = useCallback(() => {
    if (phase === "ready" || phase === "fixed") {
      setCollecting(true);
      window.setTimeout(() => setCollecting(false), 750);
      window.setTimeout(() => {
        if (phase === "fixed") {
          setScore(1);
          setPhase("scored");
        } else {
          setPhase("bug-shown");
        }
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
            Interactive Mini-Mission
          </span>
          <h2 className="mt-3 font-display text-3xl font-black text-white sm:text-5xl">
            SOMETHING&apos;S NOT RIGHT...
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm font-semibold text-white/70 sm:text-base">
            Fly the Wau Bulan into the golden coin. Spot what goes wrong, then
            patch the code!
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
                pilotEnabled={phase === "ready" || phase === "fixed"}
                fixed={isFixed}
                onCollected={handleCollected}
              />

              {/* Score HUD */}
              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#121636]/90 px-4 py-2.5 shadow-lg backdrop-blur">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFC93C]/20 text-[#FFC93C]">
                  <Coins size={18} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/55">
                    Score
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
                    "Move your mouse or arrow keys to fly into the coin!"}
                  {collecting && "Collecting..."}
                  {phase === "bug-shown" &&
                    "Whoa! You grabbed it, but Score is still 0?!"}
                  {phase === "fixed" &&
                    "Patched! Fly into the coin again to test your fix!"}
                  {phase === "scored" && "Score: 1 — Bug squashed!"}
                </p>
              </div>
            </div>

            {/* Block-First Mini Patcher + Fix Button (no macOS dots) */}
            <div className="flex flex-col items-stretch justify-between gap-4 border-t border-white/10 bg-[#121533] p-5 sm:flex-row sm:items-center">
              <motion.div
                animate={
                  phase === "bug-shown" && !reducedMotion
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : {}
                }
                transition={{ duration: 0.45 }}
                className={`overflow-hidden rounded-2xl border shadow-lg transition-colors ${
                  phase === "bug-shown"
                    ? "border-[#E45858]/70 bg-[#2B1628] ring-4 ring-[#E45858]/20"
                    : isFixed
                      ? "border-[#22A06B]/70 bg-[#112A24] ring-4 ring-[#22A06B]/20"
                      : "border-white/15 bg-[#1B1F47]"
                }`}
                data-testid="landing-code-card"
              >
                <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-black/20 px-4 py-1.5 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 text-white/75">
                    <Puzzle size={12} className="text-[#C4B5FD]" aria-hidden="true" />
                    Coin Block
                  </span>
                  {phase === "bug-shown" && (
                    <span className="rounded-full bg-[#E45858]/25 px-2 py-0.5 text-[10px] font-black text-[#FF8A8A]">
                      BUG FOUND
                    </span>
                  )}
                  {isFixed && (
                    <span className="rounded-full bg-[#22A06B]/25 px-2 py-0.5 text-[10px] font-black text-[#34D399]">
                      PATCHED ✓
                    </span>
                  )}
                </div>

                {/* Matching Blockly Block + 1-line JS caption */}
                <div className="space-y-2 px-4 py-3">
                  <div className="inline-flex items-center gap-2 rounded-xl bg-[#6450D2] px-3.5 py-2 font-display text-sm font-extrabold text-white shadow">
                    <span>add</span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-sm font-black ${
                        isFixed
                          ? "bg-[#34D399] text-[#121633]"
                          : "bg-[#FF7B7B] text-[#121633]"
                      }`}
                    >
                      {isFixed ? "1" : "0"}
                    </span>
                    <span>to score</span>
                  </div>
                  <p className="font-mono text-[11px] text-white/55">
                    JS: <span className="text-white/80">score += {isFixed ? "1" : "0"};</span>
                  </p>
                </div>
              </motion.div>

              {/* Action Control */}
              <div className="flex flex-col items-center gap-2 sm:items-end">
                {phase === "bug-shown" ? (
                  <motion.button
                    initial={{ scale: 0.92 }}
                    animate={{ scale: 1 }}
                    onClick={handleFix}
                    className="btn-adventure w-full cursor-pointer px-7 py-3.5 text-sm sm:w-auto sm:text-base"
                    data-testid="fix-the-bug"
                  >
                    <Wrench size={18} aria-hidden="true" />
                    FIX BLOCK (+0 → +1)
                  </motion.button>
                ) : phase === "scored" ? (
                  <div className="flex flex-col items-center gap-2 sm:items-end">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/40 bg-[#22A06B]/20 px-4 py-2 text-xs font-black text-[#34D399] sm:text-sm">
                      <Sparkles size={15} aria-hidden="true" /> You just fixed a Variable bug!
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href="/connect"
                        className="btn-adventure px-4 py-2 text-xs font-extrabold"
                      >
                        Play All 5 Missions →
                      </Link>
                      <button
                        onClick={handleReset}
                        className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        Replay
                      </button>
                    </div>
                  </div>
                ) : (
                  <span className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-center text-xs font-bold text-white/60">
                    {phase === "fixed"
                      ? "Now fly to the coin again →"
                      : "Fly the kite into the coin to spot the bug!"}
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
    title: "Play on ILMUplay Go Console",
    desc: "Fly your Wau Bulan on your handheld console — every mechanic starts broken until you fix it!",
    icon: Gamepad2,
    accent: "from-[#2D6BFF] to-[#6D4AFF]",
    badge: "bg-[#2D6BFF]/20 text-[#93C5FD]",
  },
  {
    step: "02",
    title: "Explore Mini-Toys & Blocks",
    desc: "When a bug stops your flight, test it in a 5-second interactive toy with your talking AI Mentor.",
    icon: Puzzle,
    accent: "from-[#F4711C] to-[#FFC93C]",
    badge: "bg-[#F4711C]/20 text-[#FFB86B]",
  },
  {
    step: "03",
    title: "Beam Live Fixes & Collect Cards",
    desc: "Wirelessly hot-patch your console in under a second and unlock collectible Concept Power Cards!",
    icon: Code2,
    accent: "from-[#2BBFA3] to-[#22A06B]",
    badge: "bg-[#2BBFA3]/20 text-[#6EE7B7]",
  },
];

function QuestLoop() {
  return (
    <section
      aria-label="How ILMUplay works"
      className="relative bg-[#191936] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <RiseIn className="text-center">
          <h2 className="font-display text-2xl font-black text-white sm:text-4xl">
            YOUR 3-STEP{" "}
            <span className="text-[#FFC93C]">CODING QUEST</span>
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
// SECTION 3.5 — Interactive Concept Power Cards + Meet ILMU Mentor
// ---------------------------------------------------------------------------

function SuperpowerDeckSection() {
  return (
    <section
      aria-label="Coding superpowers and AI mentor"
      className="relative overflow-hidden bg-[#15183B] py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Meet ILMU Mentor Banner */}
        <RiseIn>
          <div className="mb-12 flex flex-col items-center justify-between gap-6 rounded-[2rem] border border-white/15 bg-gradient-to-r from-[#22275C] via-[#2A2F6E] to-[#1D2250] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:flex-row sm:p-8">
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-white/15 bg-[#141838]">
                <MentorAvatar size={84} emotion="happy" gesture="greeting" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC93C]/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#FFC93C]">
                  <Sparkles size={12} aria-hidden="true" />
                  Your Talking AI Coding Buddy
                </span>
                <h2 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">
                  Meet ILMU Mentor — Clues Without Spoilers!
                </h2>
                <p className="mt-1.5 max-w-xl text-sm font-semibold text-white/75">
                  Stuck on a bug? Ask ILMU Mentor anytime. It speaks out loud, walks you through interactive mini-toys, and helps you discover the fix yourself.
                </p>
              </div>
            </div>
            <Link
              href="/connect"
              className="btn-adventure shrink-0 px-6 py-3.5 text-sm font-extrabold"
            >
              Pair Your Console →
            </Link>
          </div>
        </RiseIn>

        {/* Interactive Flippable Concept Power Cards Preview */}
        <RiseIn className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6EE7B7]/30 bg-[#2BBFA3]/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
            <Trophy size={13} aria-hidden="true" />
            Tap Any Card to Flip It!
          </span>
          <h2 className="mt-3 font-display text-3xl font-black text-white sm:text-4xl">
            COLLECT ALL 5{" "}
            <span className="text-[#FFC93C]">CODING POWER CARDS</span>
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm font-semibold text-white/70 sm:text-base">
            Every bug you squash unlocks a collectible card — start with colorful blocks on the front, flip to see real JavaScript on the back!
          </p>
        </RiseIn>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONCEPT_CARDS.slice(0, 3).map((card) => (
            <ConceptPowerCard key={card.missionId} card={card} unlocked />
          ))}
        </div>
        <div className="mx-auto mt-4 grid max-w-4xl gap-4 sm:grid-cols-2">
          {CONCEPT_CARDS.slice(3).map((card) => (
            <ConceptPowerCard key={card.missionId} card={card} unlocked />
          ))}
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
            READY,{" "}
            <span className="bg-gradient-to-r from-[#C4B5FD] via-[#FFB86B] to-[#FFC93C] bg-clip-text text-transparent">
              BUG DETECTIVE?
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm font-semibold text-white/70 sm:text-base">
            Start with Wau Adventure today — 5 escalating missions with real code,
            instant previews, and an AI coding buddy. More Malaysian worlds are on the way.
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
                    <Coins size={16} className="text-[#FFC93C]" aria-hidden="true" />
                    <span className="text-xs font-extrabold text-white sm:text-sm">
                      Mission 01 · Wrong Direction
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
                      Playable Now
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white/65">
                    5 missions · 5 real bugs · 1 hero: you
                  </p>
                </div>
                <span className="btn-adventure px-7 py-3.5 text-sm sm:text-base">
                  EXPLORE THE GAME →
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
            ILMU<span className="text-[#FFC93C]">play</span>
          </span>
          <span className="text-xs font-medium text-white/45">
            · Play. Debug. Learn.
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
