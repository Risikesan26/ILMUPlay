"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Coins, Play, RotateCcw, Shield, StepForward } from "lucide-react";

// ---------------------------------------------------------------------------
// ConceptToy — Zero-scroll interactive CS concept labs (one per mission).
// Left: Tactile visual playground. Right: Live code/memory/logic trace +
// 1-line golden CS takeaway so 9–15 year olds genuinely grasp WHY the bug
// happens before jumping into Code Lab.
// ---------------------------------------------------------------------------

export function ConceptToy({ mission }: { mission: string }) {
  if (mission === "m1") return <MovementToy />;
  if (mission === "m2") return <VariableToy />;
  if (mission === "m3") return <ConditionToy />;
  if (mission === "m4") return <LoopToy />;
  return <FunctionToy />;
}

/* ============================================================================
 * MISSION 1 — Operators & Screen Coordinates (applyVerticalMove)
 * ========================================================================== */
function MovementToy() {
  const [fixed, setFixed] = useState(false);
  const [speed, setSpeed] = useState(20);
  const [yPos, setYPos] = useState(260); // 60 (top) .. 460 (bottom)
  const [lastMove, setLastMove] = useState<{
    btn: "UP" | "DOWN" | null;
    before: number;
    dy: number;
    after: number;
    correct: boolean;
  }>({ btn: null, before: 260, dy: 0, after: 260, correct: true });

  const move = (dir: "UP" | "DOWN") => {
    const dy =
      dir === "UP"
        ? fixed ? -speed : speed
        : fixed ? speed : -speed;
    const after = Math.max(60, Math.min(460, yPos + dy));
    setYPos(after);
    setLastMove({
      btn: dir,
      before: yPos,
      dy,
      after,
      correct: dir === "UP" ? dy < 0 : dy > 0,
    });
  };

  const percentTop = ((yPos - 40) / 460) * 100;

  return (
    <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
      {/* Left: Visual Sky + Coordinate Ruler */}
      <div className="flex flex-col justify-between gap-2.5">
        <div className="relative h-40 overflow-hidden rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100">
          {/* Y-axis coordinate ticks */}
          {[0, 250, 500].map((tick, idx) => (
            <div
              key={tick}
              className="pointer-events-none absolute inset-x-0 flex items-center"
              style={{ top: idx === 0 ? "10%" : idx === 1 ? "50%" : "86%" }}
            >
              <span className="ml-2 rounded bg-white/85 px-1.5 py-0.5 font-mono text-[10px] font-black text-sky-900">
                y={tick}
              </span>
              <span className="ml-1.5 h-px flex-1 border-t border-dashed border-sky-900/15" />
            </div>
          ))}

          {/* Animated Kite */}
          <motion.div
            animate={{ top: `${Math.max(14, Math.min(86, percentTop))}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-br from-[#F4711C] to-[#FFC93C] px-2.5 py-1.5 shadow-md">
              <span className="text-lg">🪁</span>
              <span className="font-mono text-[11px] font-black text-navy">y={yPos}</span>
            </div>
          </motion.div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => move("UP")}
              className="cursor-pointer rounded-xl bg-primary px-3 py-1.5 text-xs font-black text-white shadow-xs active:scale-95"
            >
              ▲ UP
            </button>
            <button
              type="button"
              onClick={() => move("DOWN")}
              className="cursor-pointer rounded-xl bg-navy/10 px-3 py-1.5 text-xs font-black text-navy active:scale-95 hover:bg-navy/15"
            >
              ▼ DOWN
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[10px] font-extrabold text-navy/50">speed:</span>
            {[10, 20, 40].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-[10px] font-black ${
                  speed === s ? "bg-navy text-white" : "bg-navy/5 text-navy/60"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Live Math + Operator Breakdown */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-navy/10 bg-[#121633] p-3.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-turquoise">
            Live Coordinate Math
          </span>
          <button
            type="button"
            onClick={() => {
              setFixed((v) => !v);
              setYPos(260);
              setLastMove({ btn: null, before: 260, dy: 0, after: 260, correct: true });
            }}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-black ${
              fixed ? "bg-emerald-400 text-[#121633]" : "bg-amber-400 text-[#121633]"
            }`}
          >
            {fixed ? "Fixed: -speed" : "Buggy: +speed"}
          </button>
        </div>

        <div className="space-y-1 rounded-xl bg-white/5 p-2.5 font-mono text-xs">
          <div className={lastMove.btn === "UP" ? "font-bold text-[#FFC93C]" : "text-white/60"}>
            if (up) {"{"} dy = {fixed ? "-speed" : "speed"}; {"}"}
          </div>
          <div className={lastMove.btn === "DOWN" ? "font-bold text-[#FFC93C]" : "text-white/60"}>
            if (down) {"{"} dy = {fixed ? "speed" : "-speed"}; {"}"}
          </div>
          <div className="mt-1.5 border-t border-white/10 pt-1.5 text-[11px]">
            {lastMove.btn ? (
              <span className={lastMove.correct ? "text-emerald-300" : "text-rose-300"}>
                y: {lastMove.before} {lastMove.dy >= 0 ? `+ ${lastMove.dy}` : `- ${Math.abs(lastMove.dy)}`} = <strong>{lastMove.after}</strong>{" "}
                {lastMove.dy < 0 ? "(UP ↑)" : "(DOWN ↓)"}
              </span>
            ) : (
              <span className="text-white/55">Tap ▲ UP or ▼ DOWN to trace y!</span>
            )}
          </div>
        </div>

        <p className="text-[11px] font-semibold leading-snug text-white/80">
          <strong className="text-[#FFC93C]">Concept:</strong> Screens measure <code className="text-turquoise">y = 0</code> at the <strong>TOP</strong>, so subtracting (<code className="text-turquoise">-</code>) flies UP!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 2 — Variables & Assignment (onCoinCollected)
 * ========================================================================== */
function VariableToy() {
  const [step, setStep] = useState<0 | 1 | 5>(0);
  const [score, setScore] = useState(0);
  const [history, setHistory] = useState<{ before: number; add: number; after: number }[]>([]);

  const collect = () => {
    const after = score + step;
    setScore(after);
    setHistory((h) => [...h.slice(-2), { before: score, add: step, after }]);
  };

  const reset = (nextStep: 0 | 1 | 5) => {
    setStep(nextStep);
    setScore(0);
    setHistory([]);
  };

  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      {/* Left: Visual Memory Box */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <motion.div
              key={score + "-" + history.length}
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 16 }}
              className="flex h-16 w-20 flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-white shadow-sm"
            >
              <span className="font-mono text-[10px] font-black text-amber-600">let score</span>
              <span className="font-display text-2xl font-black text-navy">{score}</span>
            </motion.div>
            <div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  step === 1
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-200 text-amber-900"
                }`}
              >
                {step === 1 ? "Just Right (+1)" : step === 0 ? "Bug: Stuck (+0)" : "Too Much (+5)"}
              </span>
              <p className="mt-1 font-mono text-xs font-black text-navy">
                score += {step};
              </p>
              <p className="text-[11px] font-semibold text-navy/60">
                same as <code className="font-mono">score = score + {step}</code>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={collect}
            className="inline-flex cursor-pointer flex-col items-center gap-0.5 rounded-2xl bg-[#FFC93C] px-3.5 py-2.5 font-display text-xs font-black text-navy shadow-md transition-transform hover:scale-105 active:scale-95"
          >
            <Coins size={18} />
            <span>+ Coin</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
          <div className="flex gap-1.5">
            {([0, 1, 5] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => reset(v)}
                className={`cursor-pointer rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-black ${
                  step === v
                    ? v === 1 ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    : "bg-white text-navy/65 hover:bg-navy/5"
                }`}
              >
                +={v}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => reset(step)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-navy/60 hover:text-navy"
          >
            <RotateCcw size={11} /> Clear
          </button>
        </div>
      </div>

      {/* Right: Memory Assignment Trace */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-navy/10 bg-[#121633] p-3.5 text-white">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-turquoise">
          Variable Memory Trace
        </span>

        <div className="min-h-[4.5rem] space-y-1 rounded-xl bg-white/5 p-2.5 font-mono text-[11px]">
          {history.length === 0 ? (
            <p className="text-white/55">Tap &ldquo;+ Coin&rdquo; to watch memory update!</p>
          ) : (
            history.map((h, i) => (
              <div key={i} className={h.add === 1 ? "text-emerald-300" : "text-amber-200"}>
                score = {h.before} + {h.add} → <strong>{h.after}</strong>
              </div>
            ))
          )}
        </div>

        <p className="text-[11px] font-semibold leading-snug text-white/80">
          <strong className="text-[#FFC93C]">Concept:</strong> A <strong>variable</strong> stores data in memory. <code className="text-turquoise">+= 1</code> reads the old total, adds 1, and saves it back!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 3 — Conditionals & Boolean Logic (shouldLoseLife)
 * ========================================================================== */
function ConditionToy() {
  const [isColliding, setIsColliding] = useState(true);
  const [shielded, setShielded] = useState(false);
  const [rule, setRule] = useState<"buggy" | "simple" | "pro">("buggy");

  const result =
    rule === "buggy"
      ? !isColliding
      : rule === "simple"
        ? isColliding
        : isColliding && !shielded;

  const expected = isColliding && !shielded;
  const matchesGoal = result === expected;

  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      {/* Left: Visual Crash + Shield Switches */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-purple-200 bg-lavender-light/55 p-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-xs">
          <div className="flex items-center gap-1.5 text-2xl">
            <span>{shielded ? "🛡️🪁" : "🪁"}</span>
            <span className="text-xs font-black text-navy/40">
              {isColliding ? "💥" : "···"}
            </span>
            <span>🪨</span>
          </div>
          <span
            className={`rounded-full px-3 py-1 font-display text-xs font-black ${
              result ? "bg-rose-500 text-white" : "bg-emerald-500 text-white"
            }`}
          >
            {result ? "Lose 1 Life ♥" : "Safe (0 Lost)"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setIsColliding((v) => !v)}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-black ${
              isColliding ? "bg-rose-500 text-white" : "bg-white text-navy/70"
            }`}
          >
            isColliding: {String(isColliding)}
          </button>
          <button
            type="button"
            onClick={() => setShielded((v) => !v)}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-black ${
              shielded ? "bg-turquoise text-navy" : "bg-white text-navy/70"
            }`}
          >
            shielded: {String(shielded)}
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: "buggy" as const, label: "!isColliding (Bug)" },
              { id: "pro" as const, label: "isColliding && !shielded (Fix)" },
            ]
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRule(r.id)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-black ${
                rule === r.id
                  ? r.id === "pro" ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                  : "bg-white text-navy/60"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Live Boolean Truth Gate */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-navy/10 bg-[#121633] p-3.5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-turquoise">
            Boolean Gate Evaluator
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${matchesGoal ? "bg-emerald-400/20 text-emerald-300" : "bg-rose-400/20 text-rose-300"}`}>
            {matchesGoal ? "Matches Goal ✓" : "Wrong Result ✕"}
          </span>
        </div>

        <div className="space-y-1 rounded-xl bg-white/5 p-2.5 font-mono text-[11px]">
          {rule === "buggy" ? (
            <>
              <div className="text-amber-200">
                !isColliding → !{String(isColliding)} = <strong>{String(!isColliding)}</strong>
              </div>
              <div className="text-rose-300">
                The ! flips true → false!
              </div>
            </>
          ) : (
            <>
              <div>
                isColliding = <strong className={isColliding ? "text-emerald-300" : "text-white/50"}>{String(isColliding)}</strong>
              </div>
              <div>
                !shielded = <strong className={!shielded ? "text-emerald-300" : "text-white/50"}>{String(!shielded)}</strong>
              </div>
              <div className="border-t border-white/10 pt-1 text-[#FFC93C]">
                {String(isColliding)} && {String(!shielded)} → <strong>{String(result)}</strong>
              </div>
            </>
          )}
        </div>

        <p className="text-[11px] font-semibold leading-snug text-white/80">
          <strong className="text-[#FFC93C]">Concept:</strong> <code className="text-turquoise">!</code> means NOT, and <code className="text-turquoise">&&</code> (AND) is only true when <strong>both</strong> sides are true!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 4 — Loops & Counter Stepping (spawnWaveObstacles)
 * ========================================================================== */
function LoopToy() {
  const [limit, setLimit] = useState<1 | 3 | 5>(1);
  const [currentI, setCurrentI] = useState(0);
  const [spawned, setSpawned] = useState<number[]>([0]);
  const [autoRunning, setAutoRunning] = useState(false);

  const stopped = currentI >= limit;

  useEffect(() => {
    if (!autoRunning) return;
    if (currentI >= limit) {
      setAutoRunning(false);
      return;
    }
    const t = setTimeout(() => {
      setSpawned((prev) => [...prev, currentI]);
      setCurrentI((i) => i + 1);
    }, 260);
    return () => clearTimeout(t);
  }, [autoRunning, currentI, limit]);

  const startOver = (nextLimit: 1 | 3 | 5, auto: boolean) => {
    setLimit(nextLimit);
    setCurrentI(0);
    setSpawned([]);
    setAutoRunning(auto);
  };

  const stepOne = () => {
    setAutoRunning(false);
    if (currentI < limit) {
      setSpawned((prev) => [...prev, currentI]);
      setCurrentI((i) => i + 1);
    } else {
      setCurrentI(0);
      setSpawned([]);
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      {/* Left: Step-by-Step Sky Spawner */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-sky-50 to-emerald-50 p-3.5">
        <div className="flex min-h-[4.5rem] flex-wrap items-center gap-2">
          {spawned.length === 0 ? (
            <span className="text-xs font-bold text-navy/45">Press ▶ Run or Step +1 to spawn obstacles…</span>
          ) : (
            spawned.map((slot) => (
              <motion.div
                key={`${limit}-${slot}`}
                initial={{ scale: 0, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                className="flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-white shadow-xs ring-2 ring-emerald-300"
              >
                <span className="text-sm">🌩️</span>
                <span className="font-mono text-[9px] font-black text-navy/70">i={slot}</span>
              </motion.div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex gap-1">
            {([1, 3, 5] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => startOver(n, true)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-black ${
                  limit === n
                    ? n === 5 ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    : "bg-white text-navy/65"
                }`}
              >
                i &lt; {n}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={stepOne}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-navy shadow-xs hover:bg-navy/5"
            >
              <StepForward size={12} /> {stopped ? "Reset" : "Step +1"}
            </button>
            <button
              type="button"
              onClick={() => startOver(limit, true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-primary px-2.5 py-1.5 text-[11px] font-black text-white"
            >
              <Play size={11} fill="currentColor" /> Run
            </button>
          </div>
        </div>
      </div>

      {/* Right: 3-Part Loop Anatomy */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-navy/10 bg-[#121633] p-3.5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-turquoise">
            For-Loop Inspector
          </span>
          <span className="font-mono text-[11px] font-black text-[#FFC93C]">
            {spawned.length} / 5 spawned
          </span>
        </div>

        <div className="space-y-1 rounded-xl bg-white/5 p-2.5 font-mono text-[11px]">
          <div>
            <span className="text-white/50">Counter:</span>{" "}
            <strong className="text-[#FFC93C]">i = {currentI}</strong>
          </div>
          <div>
            <span className="text-white/50">Check:</span>{" "}
            <strong className={stopped ? "text-rose-300" : "text-emerald-300"}>
              {currentI} &lt; {limit} → {stopped ? "FALSE (STOP!)" : "TRUE (spawn!)"}
            </strong>
          </div>
          <div>
            <span className="text-white/50">Next:</span>{" "}
            <span className="text-white/80">i++ adds 1 each loop</span>
          </div>
        </div>

        <p className="text-[11px] font-semibold leading-snug text-white/80">
          <strong className="text-[#FFC93C]">Concept:</strong> <code className="text-turquoise">for (let i = 0; i &lt; 5; i++)</code> counts 0, 1, 2, 3, 4 — repeating <strong>5 times</strong>!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 5 — Functions, Parameters & Return Values (canBlockDamage)
 * ========================================================================== */
function FunctionToy() {
  const [shieldActive, setShieldActive] = useState(true);
  const [retMode, setRetMode] = useState<"false" | "true" | "param">("false");

  const evalFn = (active: boolean) => {
    if (retMode === "false") return false;
    if (retMode === "true") return true;
    return active;
  };

  const out = evalFn(shieldActive);
  const passOn = evalFn(true) === true;
  const passOff = evalFn(false) === false;

  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      {/* Left: Visual Function Machine */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-xs">
          <div className="text-center">
            <span className="block text-[9px] font-black uppercase text-navy/45">Input</span>
            <span className="font-mono text-xs font-black text-primary">
              {String(shieldActive)}
            </span>
          </div>
          <span className="text-xs font-black text-navy/35">→</span>
          <div className="rounded-xl bg-[#1B1F47] px-2.5 py-1.5 text-center font-mono text-[10px] font-bold text-[#FFC93C]">
            return {retMode === "param" ? "shieldActive" : retMode};
          </div>
          <span className="text-xs font-black text-navy/35">→</span>
          <div className="text-center">
            <span className="block text-[9px] font-black uppercase text-navy/45">Output</span>
            <span className={`font-mono text-xs font-black ${out ? "text-emerald-600" : "text-rose-600"}`}>
              {out ? "🛡️ Block" : "💥 Hit"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setShieldActive((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
              shieldActive ? "bg-turquoise text-navy" : "bg-white text-navy/75"
            }`}
          >
            <Shield size={12} /> shieldActive: {String(shieldActive)}
          </button>

          <div className="flex gap-1">
            {(
              [
                { id: "false" as const, label: "false" },
                { id: "true" as const, label: "true" },
                { id: "param" as const, label: "shieldActive" },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRetMode(opt.id)}
                className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-[10px] font-black ${
                  retMode === opt.id
                    ? opt.id === "param" ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    : "bg-white text-navy/65"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: 2-Case Contract Table */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-navy/10 bg-[#121633] p-3.5 text-white">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-turquoise">
          Function Return Contract
        </span>

        <div className="space-y-1 rounded-xl bg-white/5 p-2.5 font-mono text-[11px]">
          <div className="flex items-center justify-between">
            <span>canBlockDamage(true)</span>
            <strong className={passOn ? "text-emerald-300" : "text-rose-300"}>
              → {String(evalFn(true))} {passOn ? "✓" : "✕"}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span>canBlockDamage(false)</span>
            <strong className={passOff ? "text-emerald-300" : "text-rose-300"}>
              → {String(evalFn(false))} {passOff ? "✓" : "✕"}
            </strong>
          </div>
        </div>

        <p className="text-[11px] font-semibold leading-snug text-white/80">
          <strong className="text-[#FFC93C]">Concept:</strong> Returning the <strong>parameter</strong> (<code className="text-turquoise">shieldActive</code>) makes one function handle both ON and OFF!
        </p>
      </div>
    </div>
  );
}
