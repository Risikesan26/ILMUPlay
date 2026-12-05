"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Coins, Play, RotateCcw, Shield, StepForward } from "lucide-react";

// ---------------------------------------------------------------------------
// ConceptToy — Zero-scroll interactive Block-First concept labs.
// Visual block pills mirror the EXACT Blockly blocks students edit next in
// Code Lab (matching colors & wording), so learning flows naturally:
//   Visual Toy + Block Preview → Edit Real Blocks → Optional Peek JS.
// ---------------------------------------------------------------------------

export function ConceptToy({ mission }: { mission: string }) {
  if (mission === "m1") return <MovementToy />;
  if (mission === "m2") return <VariableToy />;
  if (mission === "m3") return <ConditionToy />;
  if (mission === "m4") return <LoopToy />;
  return <FunctionToy />;
}

/** Styled block pill matching the Blockly blocks in Code Lab. */
function BlockChip({
  color,
  active = false,
  children,
}: {
  color: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{ backgroundColor: color }}
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-xl px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-sm transition-transform ${
        active ? "scale-[1.03] ring-2 ring-[#FFC93C]" : "opacity-95"
      }`}
    >
      {children}
    </div>
  );
}

function SlotValue({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-md bg-white/95 px-2 py-0.5 font-mono text-[11px] font-black text-navy shadow-inner">
      {children}
    </span>
  );
}

/* ============================================================================
 * MISSION 1 — Operators & Screen Coordinates (Block color: #236B93)
 * ========================================================================== */
function MovementToy() {
  const [fixed, setFixed] = useState(false);
  const [speed, setSpeed] = useState(20);
  const [yPos, setYPos] = useState(260);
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
      {/* Left: Visual Sky + Height Ruler */}
      <div className="flex flex-col justify-between gap-2.5">
        <div className="relative h-40 overflow-hidden rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100">
          {[
            { label: "Top (0)", pos: "10%" },
            { label: "Middle (250)", pos: "50%" },
            { label: "Bottom (500)", pos: "86%" },
          ].map((tick) => (
            <div
              key={tick.label}
              className="pointer-events-none absolute inset-x-0 flex items-center"
              style={{ top: tick.pos }}
            >
              <span className="ml-2 rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-black text-sky-900">
                {tick.label}
              </span>
              <span className="ml-1.5 h-px flex-1 border-t border-dashed border-sky-900/15" />
            </div>
          ))}

          <motion.div
            animate={{ top: `${Math.max(14, Math.min(86, percentTop))}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-br from-[#F4711C] to-[#FFC93C] px-2.5 py-1.5 shadow-md">
              <span className="text-lg">🪁</span>
              <span className="font-mono text-[11px] font-black text-navy">y = {yPos}</span>
            </div>
          </motion.div>
        </div>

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
            <span className="text-[10px] font-extrabold text-navy/50">Speed:</span>
            {[10, 20, 40].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-black ${
                  speed === s ? "bg-navy text-white" : "bg-navy/5 text-navy/60"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Matching Block Preview + Plain Math */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-sky-200/80 bg-[#F4F8FF] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
            How Your Blocks Work
          </span>
          <button
            type="button"
            onClick={() => {
              setFixed((v) => !v);
              setYPos(260);
              setLastMove({ btn: null, before: 260, dy: 0, after: 260, correct: true });
            }}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-black ${
              fixed ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
            }`}
          >
            {fixed ? "Fixed Blocks ✓" : "Buggy Blocks ✕"}
          </button>
        </div>

        <div className="space-y-1.5">
          <BlockChip color="#236B93" active={lastMove.btn === "UP"}>
            <span>when UP is pressed, move by</span>
            <SlotValue>{fixed ? "-speed" : "speed"}</SlotValue>
          </BlockChip>
          <BlockChip color="#236B93" active={lastMove.btn === "DOWN"}>
            <span>when DOWN is pressed, move by</span>
            <SlotValue>{fixed ? "speed" : "-speed"}</SlotValue>
          </BlockChip>
        </div>

        <div className="rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-xs">
          {lastMove.btn ? (
            <span className={lastMove.correct ? "text-emerald-700" : "text-rose-700"}>
              Height: {lastMove.before} {lastMove.dy >= 0 ? `+ ${lastMove.dy}` : `- ${Math.abs(lastMove.dy)}`} = <strong>{lastMove.after}</strong>{" "}
              {lastMove.dy < 0 ? "(Climbed UP ↑)" : "(Dropped DOWN ↓)"}
            </span>
          ) : (
            <span className="text-navy/55">Tap ▲ UP or ▼ DOWN to watch height change!</span>
          )}
        </div>

        <p className="text-[11px] font-semibold leading-snug text-navy/75">
          <strong className="text-primary">Remember:</strong> Top of screen is <strong>0</strong>. Minus (<strong>-</strong>) climbs UP, plus (<strong>+</strong>) drops DOWN!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 2 — Variables & Assignment (Block color: #6450D2)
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
              key={`${score}-${history.length}`}
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 16 }}
              className="flex h-16 w-20 flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-white shadow-sm"
            >
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-600">
                Score Box
              </span>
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
                {step === 1 ? "Just Right (+1)" : step === 0 ? "Bug: Stuck at 0" : "Too Many (+5)"}
              </span>
              <p className="mt-1 text-xs font-bold text-navy/75">
                {step === 0
                  ? "Adding 0 never changes the box!"
                  : `Each coin adds ${step} into the box.`}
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
                className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
                  step === v
                    ? v === 1 ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    : "bg-white text-navy/65 hover:bg-navy/5"
                }`}
              >
                Add {v}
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

      {/* Right: Matching Block Preview + Memory Steps */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-purple-200/80 bg-[#F7F5FF] p-3.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
          How Your Block Works
        </span>

        <div>
          <BlockChip color="#6450D2" active={history.length > 0}>
            <span>add</span>
            <SlotValue>{step}</SlotValue>
            <span>to score</span>
          </BlockChip>
        </div>

        <div className="min-h-[3.5rem] space-y-1 rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-xs">
          {history.length === 0 ? (
            <p className="text-navy/50">Tap &ldquo;+ Coin&rdquo; to watch the score box grow!</p>
          ) : (
            history.map((h, i) => (
              <div key={i} className={h.add === 1 ? "text-emerald-700" : "text-amber-700"}>
                Coin {i + 1}: {h.before} + {h.add} → <strong>{h.after}</strong>
              </div>
            ))
          )}
        </div>

        <p className="text-[11px] font-semibold leading-snug text-navy/75">
          <strong className="text-primary">Remember:</strong> A <strong>variable</strong> is a box that remembers your total and updates it on every coin!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 3 — Conditionals & Boolean Logic (Block color: #C85A25)
 * ========================================================================== */
function ConditionToy() {
  const [touching, setTouching] = useState(true);
  const [shielded, setShielded] = useState(false);
  const [rule, setRule] = useState<"buggy" | "pro">("buggy");

  const result = rule === "buggy" ? !touching : touching && !shielded;
  const expected = touching && !shielded;
  const matchesGoal = result === expected;

  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      {/* Left: Visual Crash + Shield Switches */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-orange-200 bg-orange-50/60 p-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-xs">
          <div className="flex items-center gap-1.5 text-2xl">
            <span>{shielded ? "🛡️🪁" : "🪁"}</span>
            <span className="text-xs font-black text-navy/40">
              {touching ? "💥" : "···"}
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
            onClick={() => setTouching((v) => !v)}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
              touching ? "bg-rose-500 text-white" : "bg-white text-navy/70"
            }`}
          >
            Touching Rock: {touching ? "YES" : "NO"}
          </button>
          <button
            type="button"
            onClick={() => setShielded((v) => !v)}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
              shielded ? "bg-turquoise text-navy" : "bg-white text-navy/70"
            }`}
          >
            Shield On: {shielded ? "YES" : "NO"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setRule("buggy")}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-black ${
              rule === "buggy" ? "bg-amber-400 text-navy" : "bg-white text-navy/60"
            }`}
          >
            Buggy: !isColliding
          </button>
          <button
            type="button"
            onClick={() => setRule("pro")}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-black ${
              rule === "pro" ? "bg-emerald-500 text-white" : "bg-white text-navy/60"
            }`}
          >
            Fixed: isColliding &amp;&amp; !shielded
          </button>
        </div>
      </div>

      {/* Right: Matching Block Preview + YES/NO Decision */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-orange-200/80 bg-[#FFF8F4] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#C85A25]">
            How Your Block Decides
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
              matchesGoal ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
            }`}
          >
            {matchesGoal ? "Right Answer ✓" : "Backwards ✕"}
          </span>
        </div>

        <div>
          <BlockChip color="#C85A25" active>
            <span>lose a life if</span>
            <SlotValue>{rule === "buggy" ? "!isColliding" : "isColliding && !shielded"}</SlotValue>
          </BlockChip>
        </div>

        <div className="rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-xs">
          {rule === "buggy" ? (
            <span className="text-rose-700">
              &ldquo;!&rdquo; flips YES ↔ NO — so crashing says NO and flying safely says YES!
            </span>
          ) : (
            <span className="text-emerald-700">
              Touching ({touching ? "YES" : "NO"}) AND Shield Off ({!shielded ? "YES" : "NO"}) →{" "}
              <strong>{result ? "Lose Life" : "Stay Safe"}</strong>
            </span>
          )}
        </div>

        <p className="text-[11px] font-semibold leading-snug text-navy/75">
          <strong className="text-[#C85A25]">Remember:</strong> <strong>!</strong> means NOT, and <strong>&amp;&amp;</strong> (AND) needs <strong>both</strong> checks to be YES!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 4 — Loops & Counter Stepping (Block color: #198563)
 * ========================================================================== */
function LoopToy() {
  const [limit, setLimit] = useState<1 | 3 | 5>(1);
  const [currentStep, setCurrentStep] = useState(1);
  const [spawned, setSpawned] = useState<number[]>([1]);
  const [autoRunning, setAutoRunning] = useState(false);

  const done = currentStep >= limit;

  useEffect(() => {
    if (!autoRunning) return;
    if (currentStep >= limit) {
      setAutoRunning(false);
      return;
    }
    const t = setTimeout(() => {
      const next = currentStep + 1;
      setSpawned((prev) => [...prev, next]);
      setCurrentStep(next);
    }, 260);
    return () => clearTimeout(t);
  }, [autoRunning, currentStep, limit]);

  const startOver = (nextLimit: 1 | 3 | 5, auto: boolean) => {
    setLimit(nextLimit);
    setCurrentStep(0);
    setSpawned([]);
    setAutoRunning(auto);
  };

  const stepOne = () => {
    setAutoRunning(false);
    if (currentStep < limit) {
      const next = currentStep + 1;
      setSpawned((prev) => [...prev, next]);
      setCurrentStep(next);
    } else {
      setCurrentStep(0);
      setSpawned([]);
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
      {/* Left: Step-by-Step Sky Spawner */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-sky-50 to-emerald-50 p-3.5">
        <div className="flex min-h-[4.5rem] flex-wrap items-center gap-2">
          {spawned.length === 0 ? (
            <span className="text-xs font-bold text-navy/45">
              Tap ▶ Run or Step +1 to repeat spawning…
            </span>
          ) : (
            spawned.map((num) => (
              <motion.div
                key={`${limit}-${num}`}
                initial={{ scale: 0, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                className="flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-white shadow-xs ring-2 ring-emerald-300"
              >
                <span className="text-sm">🌩️</span>
                <span className="text-[9px] font-black text-navy/70">#{num}</span>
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
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-black ${
                  limit === n
                    ? n === 5 ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    : "bg-white text-navy/65"
                }`}
              >
                {n}×
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={stepOne}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-navy shadow-xs hover:bg-navy/5"
            >
              <StepForward size={12} /> {done ? "Reset" : "Step +1"}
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

      {/* Right: Matching Block Preview + Repeat Counter */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-emerald-200/80 bg-[#F2FBF7] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#198563]">
            How Your Loop Block Works
          </span>
          <span className="text-xs font-black text-[#198563]">
            {spawned.length} / 5 clouds
          </span>
        </div>

        <div>
          <BlockChip color="#198563" active={autoRunning || spawned.length > 0}>
            <span>repeat</span>
            <SlotValue>{limit}</SlotValue>
            <span>times to spawn obstacles</span>
          </BlockChip>
        </div>

        <div className="rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-xs">
          {done ? (
            <span className={limit === 5 ? "text-emerald-700" : "text-amber-700"}>
              Finished {limit} {limit === 1 ? "pass" : "passes"} — loop stopped!{" "}
              {limit === 5 ? "Full wave ready ✓" : "Sky needs 5!"}
            </span>
          ) : (
            <span className="text-primary">
              Pass {currentStep + 1} of {limit} — spawning next obstacle…
            </span>
          )}
        </div>

        <p className="text-[11px] font-semibold leading-snug text-navy/75">
          <strong className="text-[#198563]">Remember:</strong> A <strong>loop</strong> repeats the exact same block until the repeat count is reached!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 5 — Functions & Return Values (Block color: #AB488A)
 * ========================================================================== */
function FunctionToy() {
  const [shieldActive, setShieldActive] = useState(true);
  const [retMode, setRetMode] = useState<"false" | "true" | "shieldActive">("false");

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
      {/* Left: Visual Shield Machine */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-fuchsia-200 bg-fuchsia-50/55 p-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-xs">
          <div className="text-center">
            <span className="block text-[9px] font-black uppercase text-navy/45">Shield</span>
            <span className="text-xs font-black text-primary">
              {shieldActive ? "🛡️ ON" : "🪁 OFF"}
            </span>
          </div>
          <span className="text-xs font-black text-navy/35">→</span>
          <div className="rounded-xl bg-[#AB488A] px-2.5 py-1.5 text-center text-[10px] font-extrabold text-white">
            Answer: {retMode}
          </div>
          <span className="text-xs font-black text-navy/35">→</span>
          <div className="text-center">
            <span className="block text-[9px] font-black uppercase text-navy/45">Result</span>
            <span className={`text-xs font-black ${out ? "text-emerald-600" : "text-rose-600"}`}>
              {out ? "Blocked ✓" : "Crash 💥"}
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
            <Shield size={12} /> Shield: {shieldActive ? "ON" : "OFF"}
          </button>

          <div className="flex gap-1">
            {(["false", "true", "shieldActive"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRetMode(opt)}
                className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-[10px] font-black ${
                  retMode === opt
                    ? opt === "shieldActive" ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    : "bg-white text-navy/65"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Matching Block Preview + Both Test Cases */}
      <div className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-fuchsia-200/80 bg-[#FDF5FA] p-3.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#AB488A]">
          How Your Function Block Answers
        </span>

        <div>
          <BlockChip color="#AB488A" active>
            <span>can shield block? return</span>
            <SlotValue>{retMode}</SlotValue>
          </BlockChip>
        </div>

        <div className="space-y-1 rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-xs">
          <div className="flex items-center justify-between">
            <span>When Shield is ON:</span>
            <strong className={passOn ? "text-emerald-700" : "text-rose-600"}>
              {evalFn(true) ? "Blocks ✓" : "Fails ✕"}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span>When Shield is OFF:</span>
            <strong className={passOff ? "text-emerald-700" : "text-rose-600"}>
              {evalFn(false) ? "Cheating ✕" : "Takes Hit ✓"}
            </strong>
          </div>
        </div>

        <p className="text-[11px] font-semibold leading-snug text-navy/75">
          <strong className="text-[#AB488A]">Remember:</strong> Answering with <strong>shieldActive</strong> lets one function handle both ON and OFF!
        </p>
      </div>
    </div>
  );
}
