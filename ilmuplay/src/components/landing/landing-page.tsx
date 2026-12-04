"use client";

import Link from "next/link";
import { Suspense, lazy, useState, useCallback } from "react";
import { motion, useReducedMotion as useFramerReducedMotion } from "framer-motion";
import { Play, ArrowRight, Wrench, Sparkles, Coins, Lock } from "lucide-react";
import { Logo, WauArt } from "@/components/artwork";
import { useReducedMotion, useIsMobile } from "./hooks";
import { easeOutExpo } from "./motion-primitives";
import type { DemoPhase } from "./broken-game-scene";
import {
  SilatSprintArt,
  RafflesiaGardenArt,
  DroneBatikArt,
} from "./coming-soon";

// Real-time 3D only where it matters: the hero world (lazy) and the
// broken-game demo. Everything else is DOM/SVG.
const GameWorldScene = lazy(() => import("./game-world-scene"));
const BrokenGameScene = lazy(() => import("./broken-game-scene"));

// ---------------------------------------------------------------------------
// ILMUplay immersive landing — enter a game, not a website.
// ---------------------------------------------------------------------------

export default function LandingPage() {
  const prefersReduced = useReducedMotion();
  const framerReduced = useFramerReducedMotion();
  const reducedMotion = prefersReduced || !!framerReduced;
  const isMobile = useIsMobile();

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#2B2B55]">
      <LandingNav />
      <main>
        <HeroWorld reducedMotion={reducedMotion} isMobile={isMobile} />
        <BrokenGame reducedMotion={reducedMotion} isMobile={isMobile} />
        <AdventurePortal />
      </main>
      <LandingFooter />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Nav — logo, one link, one button.
// ---------------------------------------------------------------------------

function LandingNav() {
  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: easeOutExpo }}
      className="fixed inset-x-0 top-0 z-50"
    >
      <nav
        aria-label="Landing navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6"
      >
        <Link href="/" aria-label="ILMUplay" className="flex items-center gap-2.5">
          <Logo size={40} />
          <span className="font-display text-xl font-black text-white drop-shadow">
            ILMUplay
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <a
            href="#adventure"
            className="rounded-full px-4 py-2 text-sm font-bold text-white/85 transition-colors hover:bg-white/10 hover:text-white"
          >
            Games
          </a>
          <Link
            href="/home"
            className="btn-primary px-5 py-2.5 text-sm sm:px-6"
            data-testid="play-now"
          >
            <Play size={16} fill="currentColor" aria-hidden="true" />
            Play Now
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}

// ---------------------------------------------------------------------------
// SECTION 1 — Immersive hero game world
// ---------------------------------------------------------------------------

function HeroWorld({
  reducedMotion,
  isMobile,
}: {
  reducedMotion: boolean;
  isMobile?: boolean;
}) {
  void isMobile;
  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] items-center justify-center overflow-hidden"
      aria-label="ILMUplay game world"
    >
      {/* Sky */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#1E1E46] via-[#2B2B55] to-[#3A3A6E]"
      />

      {/* 3D world (desktop) */}
      {!isMobile && (
        <div className="absolute inset-0" aria-hidden="true">
          <Suspense fallback={null}>
            <GameWorldScene reducedMotion={reducedMotion} />
          </Suspense>
        </div>
      )}

      {/* Mobile fallback: static wau art world */}
      {isMobile && (
        <div aria-hidden="true" className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#1E1E46] via-[#2B2B55] to-[#3A3A6E]" />
          <motion.div
            animate={reducedMotion ? undefined : { y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
            className="absolute left-1/2 top-[22%] -translate-x-1/2 opacity-90"
          >
            <WauArt className="w-72" />
          </motion.div>
        </div>
      )}

      {/* Dark vignette for text readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(20,20,40,0.55)_100%)]"
      />

      {/* Text — minimal, bold, three lines */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-24 text-center sm:px-6">
        <motion.h1
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15, ease: easeOutExpo }}
          className="font-display text-[2.6rem] font-black leading-[1.02] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] sm:text-6xl lg:text-7xl"
        >
          PLAY THE GAME.
          <br />
          <span className="text-lavender">BREAK THE RULES.</span>
          <br />
          <span className="text-orange">FIX THE BUGS.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: easeOutExpo }}
          className="mx-auto mt-5 max-w-md text-base font-semibold text-white/75 sm:text-lg"
        >
          An adventure where{" "}
          <span className="text-orange">YOU</span> become the programmer.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.7, ease: easeOutExpo }}
          className="mt-9"
        >
          <Link
            href="/demo"
            className="btn group bg-orange px-9 py-4 text-lg font-black text-navy shadow-[0_8px_32px_rgba(255,184,107,0.5)] hover:brightness-110 active:scale-95 sm:px-11"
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
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2"
        aria-hidden="true"
      >
        <motion.div
          animate={reducedMotion ? undefined : { y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.8 }}
          className="text-center text-[10px] font-bold uppercase tracking-[0.3em] text-white/40"
        >
          Scroll
        </motion.div>
      </motion.div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// SECTION 2 — The Broken Game (interactive)
// ---------------------------------------------------------------------------

function BrokenGame({
  reducedMotion,
  isMobile,
}: {
  reducedMotion: boolean;
  isMobile?: boolean;
}) {
  void isMobile;
  const [phase, setPhase] = useState<DemoPhase>("ready");
  const [score, setScore] = useState(0);
  // Brief "collecting" flash while the kite touches the coin.
  const [collecting, setCollecting] = useState(false);

  // Fired by the scene when the kite reaches the coin.
  const handleCollected = useCallback(() => {
    if (phase === "ready" || phase === "fixed") {
      setCollecting(true);
      window.setTimeout(() => setCollecting(false), 900);
      window.setTimeout(() => {
        if (phase === "fixed") {
          setScore(1);
          setPhase("scored");
        } else {
          setPhase("bug-shown");
        }
      }, 500);
    }
  }, [phase]);

  const handleFix = useCallback(() => {
    setPhase("fixed");
  }, []);

  const handleReset = useCallback(() => {
    setPhase("ready");
    setScore(0);
  }, []);

  return (
    <section
      id="broken-game"
      aria-label="The broken game demo"
      className="relative overflow-hidden py-20 sm:py-28"
    >
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#3A3A6E] via-[#2B2B55] to-[#191936]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[8%] top-[15%] h-40 w-40 rounded-full bg-lavender/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[10%] right-[10%] h-48 w-48 rounded-full bg-orange/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        {/* Headline */}
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: easeOutExpo }}
          className="text-center font-display text-3xl font-black text-white sm:text-5xl"
        >
          SOMETHING&apos;S NOT RIGHT...
        </motion.h2>

        {/* The mini game — interactive */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, delay: 0.15, ease: easeOutExpo }}
          className="mx-auto mt-10 max-w-3xl"
        >
          <div
            className="relative overflow-hidden rounded-[2rem] border-2 border-white/10 bg-[#232350]/80 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur"
            data-testid="broken-game-stage"
          >
            {/* Stage: fly the wau with your cursor into the coin */}
            <div className="relative h-72 sm:h-80">
              <Suspense fallback={<div className="h-full" />}>
                <BrokenGameScene
                  collected={phase === "bug-shown"}
                  collecting={collecting}
                  pilotEnabled={phase === "ready" || phase === "fixed"}
                  onCollected={handleCollected}
                />
              </Suspense>

              {/* Score HUD */}
              <div className="absolute left-4 top-4 rounded-2xl bg-navy/90 px-5 py-2.5 text-white shadow-lg">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                  Score
                </p>
                <p
                  className="font-display text-3xl font-black leading-none"
                  data-testid="landing-demo-score"
                >
                  {score}
                </p>
              </div>

              {/* Instruction / status chip */}
              <div className="absolute right-4 top-4 max-w-[55%] rounded-2xl bg-white/10 px-4 py-2.5 text-right backdrop-blur">
                <p className="text-xs font-bold leading-snug text-white/85">
                  {phase === "ready" && "Fly the kite to the coin → use your mouse or arrow keys"}
                  {collecting && "Collecting..."}
                  {phase === "bug-shown" && "Collected! But the score is still 0?!"}
                  {phase === "fixed" && "Code fixed! Fly to the coin again →"}
                  {phase === "scored" && "Score: 1 — you fixed it!"}
                </p>
              </div>
            </div>

            {/* Code card + actions */}
            <div className="flex flex-col items-center gap-4 border-t border-white/10 p-5 sm:flex-row sm:justify-between">
              {/* Floating code card */}
              <motion.div
                animate={
                  phase === "bug-shown" && !reducedMotion
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : {}
                }
                transition={{ duration: 0.45 }}
                className={`rounded-2xl px-6 py-3 font-mono text-lg font-bold shadow-lg ${
                  phase === "bug-shown"
                    ? "bg-error/90 text-white ring-4 ring-error/30"
                    : phase === "fixed" || phase === "scored"
                      ? "bg-success/90 text-white ring-4 ring-success/30"
                      : "bg-navy text-white/90"
                }`}
                data-testid="landing-code-card"
              >
                <span className="text-lavender">function</span> collectCoin() {`{`}
                <br />
                &nbsp;&nbsp;&nbsp;&nbsp;score +={" "}
                <span className={phase === "fixed" || phase === "scored" ? "text-success" : "text-error"}>
                  {phase === "fixed" || phase === "scored" ? "1" : "0"}
                </span>
                ;
                <br />
                {`}`}
              </motion.div>

              {/* Action button */}
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                {phase === "bug-shown" ? (
                  <motion.button
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    onClick={handleFix}
                    className="btn bg-success px-7 py-3 text-base font-black text-white shadow-[0_6px_24px_rgba(34,160,107,0.5)] hover:brightness-110 active:scale-95"
                    data-testid="fix-the-bug"
                  >
                    <Wrench size={18} aria-hidden="true" />
                    FIX THE BUG →
                  </motion.button>
                ) : phase === "scored" ? (
                  <div className="flex flex-col items-center gap-2 sm:flex-row">
                    <span className="inline-flex items-center gap-2 rounded-full bg-success/20 px-5 py-2.5 text-sm font-black text-success">
                      <Sparkles size={16} aria-hidden="true" /> YOU FIXED IT!
                    </span>
                    <button
                      onClick={handleReset}
                      className="rounded-full px-4 py-2 text-xs font-bold text-white/50 hover:text-white"
                    >
                      reset
                    </button>
                  </div>
                ) : (
                  <span className="rounded-2xl bg-white/5 px-5 py-3 text-xs font-bold text-white/40">
                    {phase === "fixed"
                      ? "Now fly to the coin again..."
                      : "Fly the kite into the coin to see the bug"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Can you fix it? */}
          {phase === "bug-shown" && (
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 text-center font-display text-2xl font-black text-white sm:text-3xl"
            >
              Can you <span className="text-orange">fix it?</span>
            </motion.p>
          )}
        </motion.div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// SECTION 3 — Enter the Adventure (portal + showcase)
// ---------------------------------------------------------------------------

function AdventurePortal() {
  return (
    <section
      id="adventure"
      aria-label="Enter the adventure"
      className="relative overflow-hidden py-20 sm:py-28"
    >
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#191936] to-[#2B2B55]" />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: easeOutExpo }}
          className="text-center font-display text-3xl font-black text-white sm:text-5xl"
        >
          READY,{" "}
          <span className="bg-gradient-to-r from-lavender to-orange bg-clip-text text-transparent">
            BUG DETECTIVE?
          </span>
        </motion.h2>

        {/* The game portal card */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, delay: 0.1, ease: easeOutExpo }}
          className="mx-auto mt-10 max-w-3xl"
        >
          <div className="group relative">
            {/* Glowing portal ring */}
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[2.5rem] bg-gradient-to-r from-lavender/40 via-orange/40 to-lavender/40 opacity-60 blur-xl transition-opacity duration-500 group-hover:opacity-90"
            />

            <Link
              href="/games/wau-adventure"
              className="relative block overflow-hidden rounded-[2rem] border-2 border-white/15 bg-[#232350] shadow-[0_24px_60px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:-translate-y-1.5"
              data-testid="explore-game"
            >
              {/* Game artwork */}
              <div className="relative h-60 sm:h-72">
                <WauArt className="h-full w-full object-cover" />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#232350] via-transparent to-transparent"
                />
                {/* Floating coins over the art */}
                <FloatingCoin className="left-8 top-10" />
                <FloatingCoin className="right-14 top-16" delay={0.7} />
                {/* Mission preview chip */}
                <div className="absolute bottom-4 left-5 flex items-center gap-2 rounded-2xl bg-navy/85 px-4 py-2 backdrop-blur">
                  <Coins size={16} className="text-orange" aria-hidden="true" />
                  <span className="text-sm font-extrabold text-white">
                    Mission 01 · The Missing Point
                  </span>
                </div>
              </div>

              {/* Card body — minimal */}
              <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-2xl font-black text-white sm:text-3xl">
                    Wau Adventure
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-white/60">
                    5 missions · 5 bugs · 1 hero: you
                  </p>
                </div>
                <span className="btn bg-orange px-7 py-3 text-base font-black text-navy shadow-[0_6px_24px_rgba(255,184,107,0.45)] transition-transform group-hover:scale-105">
                  EXPLORE THE GAME →
                </span>
              </div>
            </Link>
          </div>
        </motion.div>

        {/* More adventures on the way — locked teasers, not clickable */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, delay: 0.25, ease: easeOutExpo }}
          className="mx-auto mt-12 max-w-5xl"
          data-testid="coming-soon-row"
        >
          <p className="mb-4 text-center text-xs font-bold uppercase tracking-[0.25em] text-white/40">
            More adventures coming
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <ComingSoonGame
              art={<SilatSprintArt className="h-full w-full object-cover" />}
              title="Silat Sprint"
              blurb="Rooftop runner · timing bugs"
            />
            <ComingSoonGame
              art={<RafflesiaGardenArt className="h-full w-full object-cover" />}
              title="Rafflesia Garden"
              blurb="Jungle puzzler · logic bugs"
            />
            <ComingSoonGame
              art={<DroneBatikArt className="h-full w-full object-cover" />}
              title="Drone Batik"
              blurb="Pattern flyer · loop bugs"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/** A locked, non-clickable game teaser card. */
function ComingSoonGame({
  art,
  title,
  blurb,
}: {
  art: React.ReactNode;
  title: string;
  blurb: string;
}) {
  return (
    <div
      aria-label={`${title} — coming soon`}
      className="overflow-hidden rounded-[1.5rem] border-2 border-white/10 bg-white/5"
    >
      <div className="relative h-32 grayscale-[35%] sm:h-36">
        {art}
        {/* Locked veil */}
        <div aria-hidden="true" className="absolute inset-0 bg-navy/45" />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-navy/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white/85 backdrop-blur">
          <Lock size={11} aria-hidden="true" />
          Coming soon
        </span>
      </div>
      <div className="p-4">
        <h4 className="font-display text-base font-extrabold text-white/85">
          {title}
        </h4>
        <p className="mt-0.5 text-xs font-semibold text-white/45">{blurb}</p>
      </div>
    </div>
  );
}

function FloatingCoin({
  className,
  delay = 0,
}: {
  className: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden="true"
      className={`absolute ${className}`}
      animate={{ y: [0, -10, 0], rotate: [0, 10, 0] }}
      transition={{ repeat: Infinity, duration: 2.6, delay, ease: "easeInOut" }}
    >
      <div className="h-9 w-9 rounded-full bg-orange shadow-[0_0_0_6px_rgba(255,184,107,0.3)]">
        <div className="mx-auto mt-3 h-3.5 w-3.5 rounded-full bg-orange-light" />
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Footer — one line
// ---------------------------------------------------------------------------

function LandingFooter() {
  return (
    <footer className="bg-[#191936] py-7">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Logo size={28} />
          <span className="font-display text-sm font-black text-white">ILMUplay</span>
        </div>
        <Link
          href="/demo"
          className="text-xs font-bold text-lavender transition-colors hover:text-white"
        >
          Play the proof level →
        </Link>
      </div>
    </footer>
  );
}
