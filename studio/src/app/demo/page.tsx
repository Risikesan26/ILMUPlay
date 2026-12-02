"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Editor from "@monaco-editor/react";
import { motion } from "framer-motion";
import {
  Play,
  RotateCcw,
  XCircle,
  PartyPopper,
  Coins,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { textToProgram, ParseError } from "@/lib/ir-compiler";
import type { IrStatement, MissionProgram } from "@/lib/types";
import { WauKite } from "@/components/landing/wau-kite";

// ---------------------------------------------------------------------------
// THE PROOF LEVEL — one screen, one bug, one loop:
//   read the code → change it → Run → collect the coin → clear WIN or NOT YET.
//
// No navigation, no XP, no services. The wau, the coin and the score strip
// react to the *student's actual code* through the same IR the platform uses.
// ---------------------------------------------------------------------------

const BROKEN_CODE = `function collectCoin() {
    score += 0;
}`;

const WIN_TEXT = "score += 1";

/** Executes the student's collectCoin function against a tiny game state. */
function runCollectCoin(program: MissionProgram): number {
  let score = 0;
  const fn = program.functions.find((f) => f.name === "collectCoin");
  if (!fn) return score;
  const exec = (stmts: IrStatement[]) => {
    for (const s of stmts) {
      if (s.kind === "assign" && s.target === "score") {
        if (s.op === "+=") score += s.value;
        else if (s.op === "-=") score -= s.value;
        else score = s.value;
      } else if (s.kind === "repeat") {
        for (let i = 0; i < s.times; i++) exec(s.body);
      } else if (s.kind === "call" && s.name === "collectCoin") {
        exec(fn.body);
      }
    }
  };
  exec(fn.body);
  return score;
}

type Outcome =
  | { kind: "idle" }
  | { kind: "not-yet"; reason: string }
  | { kind: "win"; score: number };

export default function DemoLevelPage() {
  const [code, setCode] = useState(BROKEN_CODE);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle" });
  const [coinCollected, setCoinCollected] = useState(false);
  const [runs, setRuns] = useState(0);
  const monacoRef = useRef<{ setValue: (v: string) => void } | null>(null);

  // Live parse feedback — surfaced without blocking typing.
  const liveParseError = useMemo(() => {
    try {
      textToProgram(code);
      return null;
    } catch (e) {
      return e instanceof ParseError
        ? e.message
        : "That code can't be read yet.";
    }
  }, [code]);

  // Reset the coin whenever the code changes so every Run is a fresh flight.
  useEffect(() => {
    setCoinCollected(false);
  }, [code]);

  const handleRun = useCallback(() => {
    let program: MissionProgram | null = null;
    try {
      program = textToProgram(code);
    } catch {
      setOutcome({
        kind: "not-yet",
        reason:
          "Your code has a spelling or bracket problem, so the game can't read it. Check the highlighted line!",
      });
      return;
    }

    // Simulate the flight: the wau flies out and grabs the coin.
    setCoinCollected(true);
    setRuns((n) => n + 1);

    const score = runCollectCoin(program);
    if (score > 0) {
      setOutcome({ kind: "win", score });
    } else {
      setOutcome({
        kind: "not-yet",
        reason:
          "You collected the coin… but the score stayed at 0. Look closely at the number in your code — what happens when you add it?",
      });
    }
  }, [code]);

  const handleReset = useCallback(() => {
    setCode(BROKEN_CODE);
    monacoRef.current?.setValue(BROKEN_CODE);
    setOutcome({ kind: "idle" });
    setCoinCollected(false);
  }, []);

  const win = outcome.kind === "win";

  return (
    <div className="min-h-screen bg-cream px-4 py-5 sm:px-6">
      {/* Top bar — minimal, one exit */}
      <div className="mx-auto mb-4 flex max-w-5xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="btn-secondary px-3 py-2 text-xs"
            aria-label="Back to the ILMUplay landing page"
          >
            <ArrowLeft size={14} aria-hidden="true" /> Exit
          </Link>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary/60">
              ILMUplay · proof level
            </p>
            <h1 className="font-display text-lg font-black text-navy sm:text-xl">
              The Missing Point
            </h1>
          </div>
        </div>
        <span className="hidden rounded-full bg-lavender-light px-3 py-1.5 text-xs font-bold text-primary sm:inline-flex">
          Concept: Variables
        </span>
      </div>

      <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-2">
        {/* ---------------- GAME SIDE ---------------- */}
        <section
          aria-label="Game"
          className="card overflow-hidden"
          data-testid="demo-game"
        >
          {/* Sky stage */}
          <div className="relative aspect-[4/3] w-full select-none bg-gradient-to-b from-[#DCD6FA] to-[#EFEDFC]">
            {/* Sun + clouds decor */}
            <div className="pointer-events-none absolute right-6 top-5 h-12 w-12 rounded-full bg-orange/80" aria-hidden="true" />
            <div className="pointer-events-none absolute left-8 top-7 h-7 w-20 rounded-full bg-white/80" aria-hidden="true" />
            <div className="pointer-events-none absolute left-20 top-14 h-5 w-12 rounded-full bg-white/60" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-success/20" aria-hidden="true" />

            {/* Score HUD */}
            <div className="absolute left-4 top-4 rounded-2xl bg-navy/85 px-4 py-2 text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                Score
              </p>
              <p
                className="font-display text-3xl font-black leading-none"
                data-testid="demo-score"
              >
                {outcome.kind === "win" ? outcome.score : 0}
              </p>
            </div>

            {/* The wau — flies to the coin on Run */}
            <motion.div
              className="absolute"
              initial={false}
              animate={
                coinCollected
                  ? { left: "56%", top: "38%", rotate: 8 }
                  : { left: "16%", top: "34%", rotate: 0 }
              }
              transition={{ duration: 0.9, ease: "easeInOut" }}
              aria-hidden="true"
            >
              <WauKite width={110} />
            </motion.div>

            {/* The coin — collected or sparkling */}
            <motion.div
              className="absolute right-[18%] top-[42%]"
              animate={
                coinCollected
                  ? { scale: 0, opacity: 0 }
                  : { scale: 1, opacity: 1 }
              }
              transition={{ duration: 0.5, delay: coinCollected ? 0.55 : 0 }}
              aria-hidden="true"
            >
              <div className="h-11 w-11 rounded-full bg-orange shadow-[0_0_0_7px_rgba(255,184,107,0.35)]">
                <div className="mx-auto mt-3.5 h-4 w-4 rounded-full bg-orange-light" />
              </div>
            </motion.div>

            {/* Win confetti burst */}
            {win && (
              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 1.4 }}
                aria-hidden="true"
              >
                {Array.from({ length: 14 }).map((_, i) => (
                  <motion.span
                    key={i}
                    className={`absolute h-2.5 w-2.5 rounded-sm ${
                      i % 3 === 0 ? "bg-orange" : i % 3 === 1 ? "bg-lavender" : "bg-primary"
                    }`}
                    style={{ left: "50%", top: "45%" }}
                    initial={{ x: 0, y: 0 }}
                    animate={{
                      x: Math.cos((i / 14) * Math.PI * 2) * 110,
                      y: Math.sin((i / 14) * Math.PI * 2) * 90 + 40,
                    }}
                    transition={{ duration: 1.1, ease: "easeOut" }}
                  />
                ))}
              </motion.div>
            )}
          </div>

          {/* Mission line */}
          <div className="border-t border-navy/5 p-4">
            <p className="flex items-start gap-2 text-sm font-semibold text-navy/70">
              <Coins size={16} className="mt-0.5 shrink-0 text-orange" aria-hidden="true" />
              <span>
                Fly the wau, collect the coin, and make the score go{" "}
                <strong className="text-navy">up</strong>!
              </span>
            </p>
          </div>
        </section>

        {/* ---------------- CODE SIDE ---------------- */}
        <section
          aria-label="Code editor"
          className="card flex flex-col overflow-hidden"
          data-testid="demo-editor"
        >
          <div className="flex items-center justify-between border-b border-navy/5 px-4 py-3">
            <p className="font-mono text-xs font-bold text-navy/60">
              game.js · wau-adventure
            </p>
            <button
              onClick={handleReset}
              className="btn-ghost px-3 py-1.5 text-xs"
              aria-label="Reset the code to the original buggy version"
            >
              <RotateCcw size={13} aria-hidden="true" /> Reset
            </button>
          </div>

          <div className="h-64 sm:h-72">
            <Editor
              height="100%"
              defaultLanguage="javascript"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              onMount={(editor) => {
                monacoRef.current = editor;
              }}
              theme="vs"
              options={{
                fontSize: 16,
                fontFamily: "var(--font-inter), monospace",
                minimap: { enabled: false },
                lineNumbers: "on",
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                padding: { top: 16 },
                autoClosingBrackets: "never",
                autoClosingQuotes: "never",
                autoIndent: "keep",
                cursorBlinking: "smooth",
                wordWrap: "on",
              }}
              loading={
                <div className="flex h-full items-center justify-center text-sm text-navy/50">
                  Loading editor…
                </div>
              }
            />
          </div>

          {liveParseError && (
            <p
              role="alert"
              className="border-t border-navy/5 bg-error-light px-4 py-2 text-xs font-semibold text-error"
            >
              {liveParseError}
            </p>
          )}

          {/* THE button */}
          <div className="mt-auto border-t border-navy/5 p-4">
            <button
              onClick={handleRun}
              className="btn-primary w-full px-6 py-3.5 text-base"
              data-testid="demo-run"
            >
              <Play size={18} fill="currentColor" aria-hidden="true" />
              Run the game
            </button>
          </div>
        </section>
      </div>

      {/* ---------------- VERDICT ---------------- */}
      <div className="mx-auto mt-4 max-w-5xl" data-testid="demo-verdict-zone">
        {outcome.kind === "idle" && (
          <p className="rounded-3xl border-2 border-dashed border-navy/10 bg-white/60 px-5 py-4 text-center text-sm font-semibold text-navy/50">
            Press <strong>Run the game</strong> to see what happens. Spoiler:
            something&apos;s wrong. 🕵️
          </p>
        )}

        {outcome.kind === "not-yet" && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="demo-not-yet"
            className="flex items-start gap-3 rounded-3xl border-2 border-orange/50 bg-orange-light px-5 py-4"
          >
            <XCircle size={26} className="mt-0.5 shrink-0 text-orange" aria-hidden="true" />
            <div>
              <p className="font-display text-lg font-extrabold text-navy">
                Not yet!
              </p>
              <p className="mt-0.5 text-sm text-navy/70">{outcome.reason}</p>
              {runs > 1 && (
                <p className="mt-1 text-xs font-bold text-navy/50">
                  Attempts: {runs} — every great detective tries more than once.
                </p>
              )}
            </div>
          </motion.div>
        )}

        {win && (
          <motion.div
            role="status"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            data-testid="demo-win"
            className="flex items-start gap-3 rounded-3xl border-2 border-success/50 bg-success-light px-5 py-4"
          >
            <PartyPopper size={26} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-display text-lg font-extrabold text-navy">
                You fixed it! Score: {outcome.score} 🎉
              </p>
              <p className="mt-0.5 text-sm text-navy/70">
                You changed <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">score += 0</code>{" "}
                into <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">score += 1</code> —
                now every coin adds a real point. That&apos;s programming!
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/home" className="btn-primary px-5 py-2 text-sm">
                  <Sparkles size={15} aria-hidden="true" />
                  Play full missions
                </Link>
                <button onClick={handleReset} className="btn-secondary px-5 py-2 text-sm">
                  <RotateCcw size={15} aria-hidden="true" /> Try it again
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* hidden helper for tests */}
      <span hidden data-testid="demo-code-contains-win">
        {code.includes(WIN_TEXT) ? "yes" : "no"}
      </span>
    </div>
  );
}
