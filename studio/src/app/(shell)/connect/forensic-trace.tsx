"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Play,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";

// ---------------------------------------------------------------------------
// ForensicTrace — 0ms Console DevKit Circuit Debugger + Detective Proof
//
// Evaluates the student's live mission code instantly inside Studio so kids
// SEE the console input flow through their logic block into the game result
// (red bug vs green fix) before wirelessly beaming the hot-patch to Go.
// ---------------------------------------------------------------------------

export interface DetectiveQuestion {
  prompt: string;
  options: { id: string; label: string; correct: boolean; feedback: string }[];
}

export const DETECTIVE_CHECKS: Record<string, DetectiveQuestion> = {
  m1: {
    prompt: "Detective Proof: Why does setting dy = -speed make the Wau kite climb UP?",
    options: [
      {
        id: "top-zero",
        label: "Because y = 0 is at the top of the screen, so subtracting moves higher",
        correct: true,
        feedback: "Spot on! Screen coordinates count y downward from the top.",
      },
      {
        id: "faster",
        label: "Because negative numbers always make the kite fly faster",
        correct: false,
        feedback: "Not quite — the minus sign controls direction, not speed. Think about where y = 0 is on screen!",
      },
      {
        id: "gravity",
        label: "Because minus turns off wind gravity",
        correct: false,
        feedback: "Close guess, but it's about coordinates: y = 0 is the top edge of the screen!",
      },
    ],
  },
  m2: {
    prompt: "Detective Proof: What does `score += 1;` do every time you grab a coin?",
    options: [
      {
        id: "adds-one",
        label: "Takes the value stored in score, adds 1, and saves the new total back",
        correct: true,
        feedback: "Exactly right! Variables remember the total and update it each coin.",
      },
      {
        id: "sets-one",
        label: "Always resets score to 1 no matter how many coins you collect",
        correct: false,
        feedback: "That would be `score = 1;`. With `+= 1`, it adds 1 onto whatever score already holds!",
      },
      {
        id: "adds-zero",
        label: "Leaves score unchanged until the game ends",
        correct: false,
        feedback: "That was the bug (`score += 0;`)! Adding 1 updates the variable immediately.",
      },
    ],
  },
  m3: {
    prompt: "Detective Proof: When should `shouldLoseLife(isColliding, shielded)` return true?",
    options: [
      {
        id: "hit-no-shield",
        label: "When the kite IS touching an obstacle AND NOT shielded",
        correct: true,
        feedback: "Nailed it! `isColliding && !shielded` checks both conditions accurately.",
      },
      {
        id: "not-hitting",
        label: "When the kite is NOT touching an obstacle (`!isColliding`)",
        correct: false,
        feedback: "That was the bug! The `!` flipped true to false so real crashes did nothing.",
      },
      {
        id: "always",
        label: "Always return true even while the shield is active",
        correct: false,
        feedback: "If you ignore `shielded`, the shield won't be able to protect the kite!",
      },
    ],
  },
  m4: {
    prompt: "Detective Proof: How many obstacles does `for (let i = 0; i < 5; i++)` spawn?",
    options: [
      {
        id: "five",
        label: "5 obstacles — the loop runs for i = 0, 1, 2, 3, and 4",
        correct: true,
        feedback: "Boom! Starting at 0 and stopping before 5 repeats exactly 5 times.",
      },
      {
        id: "six",
        label: "6 obstacles — including i = 5",
        correct: false,
        feedback: "Careful! `< 5` stops as soon as `i` reaches 5, so it runs 0, 1, 2, 3, 4 (five times).",
      },
      {
        id: "one",
        label: "Only 1 obstacle because i starts at 0",
        correct: false,
        feedback: "`i++` adds 1 each loop pass until `i < 5` becomes false!",
      },
    ],
  },
  m5: {
    prompt: "Detective Proof: Why should `canBlockDamage(shieldActive)` return `shieldActive`?",
    options: [
      {
        id: "dynamic",
        label: "So the function answers true when the shield glows and false when it's off",
        correct: true,
        feedback: "Yes! Returning the parameter makes the function reusable for every collision.",
      },
      {
        id: "always-true",
        label: "Because returning true forever makes the kite invincible",
        correct: false,
        feedback: "If it always returned true, you could never take damage even with no shield!",
      },
      {
        id: "always-false",
        label: "Because functions can only return true or false literals",
        correct: false,
        feedback: "Functions can return variables and parameters like `shieldActive` too!",
      },
    ],
  },
};

/** Safe lightweight dry-run evaluator for the 5 Wau Adventure mission functions. */
function runDryTrace(mission: string, code: string, params: {
  m1Dir: "up" | "down";
  m2Coins: number;
  m3Colliding: boolean;
  m3Shielded: boolean;
  m5Shield: boolean;
}): {
  inputLabel: string;
  logicSummary: string;
  outputLabel: string;
  healthy: boolean;
  detail: string;
  visualMetric: number;
} {
  if (mission === "m1") {
    const upMatch = code.match(/if\s*\(\s*up\s*\)\s*\{\s*dy\s*=\s*(-?\s*speed|-?\d+)\s*;/);
    const downMatch = code.match(/if\s*\(\s*down\s*\)\s*\{\s*dy\s*=\s*(-?\s*speed|-?\d+)\s*;/);
    const evalExpr = (raw: string | undefined, fallback: number) => {
      if (!raw) return fallback;
      const clean = raw.replace(/\s+/g, "");
      if (clean === "speed") return 5;
      if (clean === "-speed") return -5;
      const num = Number(clean);
      return Number.isFinite(num) ? num : fallback;
    };
    const upDy = evalExpr(upMatch?.[1], 5);
    const downDy = evalExpr(downMatch?.[1], -5);
    const dy = params.m1Dir === "up" ? upDy : downDy;
    const expectedSign = params.m1Dir === "up" ? dy < 0 : dy > 0;
    const bothCorrect = upDy < 0 && downDy > 0;
    const nextY = 270 + dy;
    return {
      inputLabel: params.m1Dir === "up" ? "Console D-Pad: ▲ UP" : "Console D-Pad: ▼ DOWN",
      logicSummary: params.m1Dir === "up" ? `dy = ${upMatch?.[1]?.trim() ?? "?"} (${dy > 0 ? `+${dy}` : dy})` : `dy = ${downMatch?.[1]?.trim() ?? "?"} (${dy > 0 ? `+${dy}` : dy})`,
      outputLabel: `kite.y: 270 → ${nextY} (${dy < 0 ? "Flew UP ↑" : dy > 0 ? "Flew DOWN ↓" : "Stuck"})`,
      healthy: expectedSign && bothCorrect,
      detail: bothCorrect
        ? "Both UP (-speed) and DOWN (+speed) match screen coordinates!"
        : !expectedSign
          ? `Bug detected! Pressing ${params.m1Dir.toUpperCase()} pushed the kite the wrong way.`
          : "This direction works — check the opposite direction block too!",
      visualMetric: nextY,
    };
  }

  if (mission === "m2") {
    const addMatch = code.match(/score\s*\+=\s*(-?\d+)\s*;/);
    const eqMatch = code.match(/score\s*=\s*score\s*\+\s*(-?\d+)\s*;/);
    const delta = addMatch ? Number(addMatch[1]) : eqMatch ? Number(eqMatch[1]) : 0;
    const total = params.m2Coins * delta;
    const healthy = delta === 1;
    return {
      inputLabel: `Console Event: ${params.m2Coins} coin${params.m2Coins === 1 ? "" : "s"} touched`,
      logicSummary: `score += ${delta}`,
      outputLabel: `score: 0 → ${total} (${delta >= 0 ? `+${delta}` : delta} per coin)`,
      healthy,
      detail: healthy
        ? "Each collected coin adds exactly +1 to the score variable!"
        : delta === 0
          ? "Bug detected! Adding 0 keeps the score frozen at 0."
          : `Close! Currently adding ${delta} per coin — the game expects +1 per coin.`,
      visualMetric: total,
    };
  }

  if (mission === "m3") {
    const condMatch = code.match(/if\s*\(([^)]+)\)\s*\{\s*(?:hitDetected\s*=\s*true|return\s+true)/);
    const cond = condMatch?.[1]?.replace(/\s+/g, "") ?? "!isColliding";
    const evalCond = (c: boolean, s: boolean) => {
      if (cond === "!isColliding") return !c && !s;
      if (cond === "isColliding") return c && !s;
      if (cond === "isColliding&&!shielded") return c && !s;
      if (cond === "isColliding&&shielded") return c && s;
      if (cond === "shielded") return s && !s;
      return false;
    };
    const losesLife = evalCond(params.m3Colliding, params.m3Shielded);
    const expected = params.m3Colliding && !params.m3Shielded;
    const allCasesCorrect =
      evalCond(true, false) === true &&
      evalCond(false, false) === false &&
      evalCond(true, true) === false;
    return {
      inputLabel: `isColliding=${String(params.m3Colliding)}, shielded=${String(params.m3Shielded)}`,
      logicSummary: `if (${condMatch?.[1]?.trim() ?? "!isColliding"})`,
      outputLabel: losesLife ? "Result: Lose 1 Life (-1 ♥)" : "Result: Safe (0 ♥ lost)",
      healthy: losesLife === expected && allCasesCorrect,
      detail: allCasesCorrect
        ? "Condition accurately triggers damage only on unshielded collisions!"
        : "Bug detected! Unshielded hits must return true, and non-hits/shielded hits must return false.",
      visualMetric: losesLife ? 1 : 0,
    };
  }

  if (mission === "m4") {
    const loopMatch = code.match(/i\s*<\s*(-?\d+)\s*;/);
    const count = loopMatch ? Math.max(0, Math.min(12, Number(loopMatch[1]))) : 1;
    const healthy = count === 5;
    return {
      inputLabel: "Console Event: startRun() opening wave",
      logicSummary: `for (i = 0; i < ${count}; i++)`,
      outputLabel: `Spawned ${count} / 5 obstacles`,
      healthy,
      detail: healthy
        ? "Loop runs 5 times (i = 0, 1, 2, 3, 4) — full opening wave ready!"
        : count < 5
          ? `Sky feels too empty! Loop stops after ${count} instead of 5.`
          : `Too crowded! Loop spawns ${count} obstacles — the wave should have exactly 5.`,
      visualMetric: count,
    };
  }

  // m5
  const retMatch = code.match(/return\s+([a-zA-Z0-9_]+)\s*;/);
  const returnedToken = retMatch?.[1] ?? "false";
  const evalShield = (active: boolean) => {
    if (returnedToken === "shieldActive" || returnedToken === "blockDamage" || returnedToken === "shieldReady") {
      return active;
    }
    if (returnedToken === "true") return true;
    return false;
  };
  const blocks = evalShield(params.m5Shield);
  const allCorrect = evalShield(true) === true && evalShield(false) === false;
  return {
    inputLabel: `Console Event: shieldActive = ${String(params.m5Shield)}`,
    logicSummary: `return ${returnedToken};`,
    outputLabel: blocks ? "Shield Blocked Hit! (🛡 Saved)" : "No Block (💥 Crash!)",
    healthy: blocks === params.m5Shield && allCorrect,
    detail: allCorrect
      ? "Function dynamically returns the real shield state — blocks when ON, vulnerable when OFF!"
      : returnedToken === "true"
        ? "Careful! Returning true always makes the kite invincible even when the shield is OFF."
        : "Bug detected! Returning false ignores the glowing shield completely.",
    visualMetric: blocks ? 1 : 0,
  };
}

/** Find the primary line in `code` that differs from `starter` (or the buggy target line). */
const TARGET_HIGHLIGHT_PATTERNS: Record<string, RegExp> = {
  m1: /dy\s*=\s*-?\s*speed|dy\s*=\s*-?\d+/,
  m2: /score\s*(\+=|=)\s*/,
  m3: /if\s*\((!isColliding|isColliding|shielded)/,
  m4: /for\s*\(.*i\s*</,
  m5: /return\s+(false|true|shieldActive|blockDamage|shieldReady)\s*;/,
};

export function ForensicTrace({
  mission,
  code,
  solved,
  detectivePassed,
  onDetectivePassed,
  highlightDetective,
}: {
  mission: string;
  code: string;
  solved: boolean;
  detectivePassed: boolean;
  onDetectivePassed: () => void;
  highlightDetective: boolean;
}) {
  const [m1Dir, setM1Dir] = useState<"up" | "down">("up");
  const [m2Coins, setM2Coins] = useState(1);
  const [m3Colliding, setM3Colliding] = useState(true);
  const [m3Shielded, setM3Shielded] = useState(false);
  const [m5Shield, setM5Shield] = useState(true);
  const [pulseStep, setPulseStep] = useState<number>(3);
  const [showXray, setShowXray] = useState(true);

  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [detectiveFeedback, setDetectiveFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const trace = useMemo(
    () => runDryTrace(mission, code, { m1Dir, m2Coins, m3Colliding, m3Shielded, m5Shield }),
    [mission, code, m1Dir, m2Coins, m3Colliding, m3Shielded, m5Shield],
  );

  // Trigger a crisp 3-step circuit animation whenever the student edits blocks or clicks Trace
  const triggerCircuitPulse = () => {
    setPulseStep(1);
  };

  useEffect(() => {
    setPulseStep(1);
  }, [code, m1Dir, m2Coins, m3Colliding, m3Shielded, m5Shield]);

  useEffect(() => {
    if (pulseStep >= 3) return;
    const t = setTimeout(() => setPulseStep((s) => s + 1), 170);
    return () => clearTimeout(t);
  }, [pulseStep]);

  const check = DETECTIVE_CHECKS[mission];
  const highlightRe = TARGET_HIGHLIGHT_PATTERNS[mission];

  return (
    <div className="space-y-4">
      {/* ===== 1. Console DevKit Forensic Circuit (0ms Dry-Run) ===== */}
      <div className="overflow-hidden rounded-2xl border-2 border-navy/10 bg-[#121633] text-white shadow-inner">
        {/* DevKit header + interactive test controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1B1F47] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Cpu size={15} className="text-turquoise" aria-hidden="true" />
            <span className="font-display text-xs font-black uppercase tracking-wider text-white">
              Console X-Ray Trace
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                trace.healthy
                  ? "bg-emerald-400/20 text-emerald-300"
                  : "bg-rose-400/20 text-rose-300"
              }`}
            >
              {trace.healthy ? "Fix Ready" : "Bug Active"}
            </span>
          </div>

          {/* Interactive simulator controls per mission */}
          <div className="flex flex-wrap items-center gap-1.5">
            {mission === "m1" && (
              <>
                <button
                  type="button"
                  onClick={() => setM1Dir("up")}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    m1Dir === "up" ? "bg-tangerine text-white" : "bg-white/10 text-white/70 hover:bg-white/20"
                  }`}
                >
                  ▲ Press UP
                </button>
                <button
                  type="button"
                  onClick={() => setM1Dir("down")}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    m1Dir === "down" ? "bg-tangerine text-white" : "bg-white/10 text-white/70 hover:bg-white/20"
                  }`}
                >
                  ▼ Press DOWN
                </button>
              </>
            )}

            {mission === "m2" && (
              <button
                type="button"
                onClick={() => setM2Coins((c) => (c >= 3 ? 1 : c + 1))}
                className="cursor-pointer rounded-lg bg-[#FFC93C] px-2.5 py-1 text-[11px] font-black text-[#1B1F47] transition-transform active:scale-95"
              >
                + Collect Coin ({m2Coins})
              </button>
            )}

            {mission === "m3" && (
              <>
                <button
                  type="button"
                  onClick={() => setM3Colliding((v) => !v)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                    m3Colliding ? "bg-rose-500 text-white" : "bg-white/10 text-white/70"
                  }`}
                >
                  Hit: {m3Colliding ? "YES" : "NO"}
                </button>
                <button
                  type="button"
                  onClick={() => setM3Shielded((v) => !v)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                    m3Shielded ? "bg-turquoise text-[#121633]" : "bg-white/10 text-white/70"
                  }`}
                >
                  Shield: {m3Shielded ? "ON" : "OFF"}
                </button>
              </>
            )}

            {mission === "m4" && (
              <button
                type="button"
                onClick={triggerCircuitPulse}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-turquoise px-2.5 py-1 text-[11px] font-black text-[#121633]"
              >
                <Play size={11} fill="currentColor" /> Replay Loop
              </button>
            )}

            {mission === "m5" && (
              <button
                type="button"
                onClick={() => setM5Shield((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                  m5Shield ? "bg-turquoise text-[#121633]" : "bg-white/10 text-white/75"
                }`}
              >
                <Shield size={11} /> Shield: {m5Shield ? "ON" : "OFF"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowXray((v) => !v)}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-[#C4B5FD] hover:bg-white/10"
            >
              {showXray ? "Hide JS X-Ray" : "Show JS X-Ray"}
            </button>
          </div>
        </div>

        {/* 3-Step Animated Circuit Flow */}
        <div className="grid gap-2.5 p-4 sm:grid-cols-3">
          {/* Step 1: Console Input */}
          <motion.div
            animate={{ opacity: pulseStep >= 1 ? 1 : 0.45, scale: pulseStep === 1 ? 1.02 : 1 }}
            className="rounded-xl border border-white/15 bg-white/5 p-3"
          >
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#93C5FD]">
              1 · Console Input
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-white">{trace.inputLabel}</p>
          </motion.div>

          {/* Step 2: Logic Block Executed */}
          <motion.div
            animate={{ opacity: pulseStep >= 2 ? 1 : 0.45, scale: pulseStep === 2 ? 1.02 : 1 }}
            className={`rounded-xl border p-3 ${
              trace.healthy
                ? "border-emerald-400/40 bg-emerald-500/10"
                : "border-amber-400/40 bg-amber-500/10"
            }`}
          >
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFC93C]">
              2 · Your Block Ran
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-white">{trace.logicSummary}</p>
          </motion.div>

          {/* Step 3: Live Outcome */}
          <motion.div
            animate={{ opacity: pulseStep >= 3 ? 1 : 0.45, scale: pulseStep === 3 ? 1.02 : 1 }}
            className={`rounded-xl border p-3 ${
              trace.healthy
                ? "border-emerald-400/50 bg-emerald-500/15"
                : "border-rose-400/50 bg-rose-500/15"
            }`}
          >
            <p
              className={`flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider ${
                trace.healthy ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {trace.healthy ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
              3 · Console Output
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-white">{trace.outputLabel}</p>
          </motion.div>
        </div>

        {/* Visual Mini-Track for M4 loops / M1 kite / diagnosis line */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0E1128] px-4 py-2.5 text-xs">
          <p className={`font-semibold ${trace.healthy ? "text-emerald-300" : "text-amber-200"}`}>
            {trace.detail}
          </p>
          {mission === "m4" && (
            <div className="flex items-center gap-1" aria-label={`${trace.visualMetric} spawned obstacles`}>
              {Array.from({ length: Math.min(8, Math.max(1, trace.visualMetric)) }).map((_, i) => (
                <motion.span
                  key={`${trace.visualMetric}-${i}`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.06 }}
                  className={`flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px] font-black ${
                    trace.healthy ? "bg-emerald-400 text-[#121633]" : "bg-amber-400 text-[#121633]"
                  }`}
                >
                  {i}
                </motion.span>
              ))}
            </div>
          )}
        </div>

        {/* Live X-Ray JavaScript Preview (learners see real JS mirror their blocks!) */}
        {showXray && (
          <div className="border-t border-white/10 bg-[#0B0E22] px-4 py-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#C4B5FD]">
              <Zap size={11} aria-hidden="true" />
              Live X-Ray JavaScript (auto-generated from your blocks)
            </p>
            <pre className="max-h-36 overflow-auto font-mono text-[12px] leading-5 text-white/75">
              {code.split("\n").map((line, idx) => {
                const isTarget = highlightRe?.test(line) ?? false;
                return (
                  <div
                    key={idx}
                    className={`rounded px-2 ${
                      isTarget
                        ? trace.healthy
                          ? "bg-emerald-500/20 font-bold text-emerald-200"
                          : "bg-amber-500/20 font-bold text-amber-200"
                        : ""
                    }`}
                  >
                    <span className="mr-3 inline-block w-4 select-none text-right text-white/30">
                      {idx + 1}
                    </span>
                    {line || " "}
                  </div>
                );
              })}
            </pre>
          </div>
        )}
      </div>

      {/* ===== 2. 1-Tap Detective Proof (Proves Understanding Before Beaming) ===== */}
      {check && !solved && (
        <motion.div
          animate={highlightDetective && !detectivePassed ? { x: [0, -5, 5, -3, 3, 0] } : {}}
          transition={{ duration: 0.35 }}
          className={`rounded-2xl border-2 p-4 transition-colors ${
            detectivePassed
              ? "border-emerald-300 bg-emerald-50/75"
              : highlightDetective
                ? "border-tangerine bg-amber-50"
                : "border-primary/20 bg-lavender-light/55"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-display text-sm font-black text-navy">
              <Sparkles size={15} className={detectivePassed ? "text-emerald-600" : "text-primary"} aria-hidden="true" />
              {check.prompt}
            </p>
            {detectivePassed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                <CheckCircle2 size={12} /> Verified!
              </span>
            )}
          </div>

          <div className="mt-3 grid gap-2">
            {check.options.map((opt) => {
              const isSelected = selectedOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={detectivePassed}
                  onClick={() => {
                    setSelectedOption(opt.id);
                    setDetectiveFeedback({ ok: opt.correct, text: opt.feedback });
                    if (opt.correct) onDetectivePassed();
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-bold transition-all disabled:cursor-default ${
                    isSelected && opt.correct
                      ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                      : isSelected && !opt.correct
                        ? "border-rose-300 bg-rose-50 text-rose-900"
                        : "border-navy/10 bg-white text-navy hover:border-primary/40 hover:bg-white"
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && opt.correct && <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />}
                </button>
              );
            })}
          </div>

          {detectiveFeedback && (
            <p
              role="status"
              className={`mt-2.5 text-xs font-extrabold ${
                detectiveFeedback.ok ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {detectiveFeedback.text}
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}
