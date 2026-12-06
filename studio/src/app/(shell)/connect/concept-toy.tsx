"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Coins, Play, RotateCcw, Shield } from "lucide-react";

// ---------------------------------------------------------------------------
// ConceptToy — Minimal, single-surface interactive mini-labs for ages 9–15.
// Each mission is ONE uncluttered card:
//   Top:  Live Scratch-style block pill with inline value switcher + result tag
//   Body: Simple visual toy that reacts immediately when tapped
// ---------------------------------------------------------------------------

export function ConceptToy({ mission }: { mission: string }) {
  if (mission === "m1") return <MovementToy />;
  if (mission === "m2") return <VariableToy />;
  if (mission === "m3") return <ConditionToy />;
  if (mission === "m4") return <LoopToy />;
  return <FunctionToy />;
}

/** Minimal inline option pills sitting directly inside a Scratch-style block. */
function InlineBlockPicker<T extends string | number>({
  options,
  value,
  goodValue,
  onChange,
  format = (v) => String(v),
}: {
  options: readonly T[];
  value: T;
  goodValue: T;
  onChange: (next: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <span className="inline-flex items-center gap-0.5 rounded-lg bg-black/20 p-0.5">
      {options.map((opt) => {
        const active = opt === value;
        const isGood = opt === goodValue;
        return (
          <button
            key={String(opt)}
            type="button"
            onClick={() => onChange(opt)}
            className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[11px] font-black transition-all ${
              active
                ? isGood
                  ? "bg-emerald-300 text-[#0B2E22] shadow-xs"
                  : "bg-white text-navy shadow-xs"
                : "text-white/80 hover:bg-white/15 hover:text-white"
            }`}
          >
            {format(opt)}
          </button>
        );
      })}
    </span>
  );
}

/* ============================================================================
 * MISSION 1 — Operators & Screen Coordinates
 * ========================================================================== */
function MovementToy() {
  const [fixed, setFixed] = useState(false);
  const [yPos, setYPos] = useState(250);
  const [last, setLast] = useState<{ dir: "UP" | "DOWN"; dy: number; ok: boolean } | null>(null);

  const step = 40;
  const move = (dir: "UP" | "DOWN") => {
    const dy = dir === "UP" ? (fixed ? -step : step) : fixed ? step : -step;
    setYPos((prev) => Math.max(50, Math.min(450, prev + dy)));
    setLast({ dir, dy, ok: dir === "UP" ? dy < 0 : dy > 0 });
  };

  const percentTop = ((yPos - 40) / 420) * 100;

  return (
    <div className="space-y-3 rounded-2xl border border-navy/10 bg-[#F7F9FF] p-3.5">
      {/* Top: Inline Block + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#0284C7] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-xs">
          <span>UP → set dy to</span>
          <InlineBlockPicker
            options={["speed", "-speed"] as const}
            value={fixed ? "-speed" : "speed"}
            goodValue="-speed"
            onChange={(v) => {
              setFixed(v === "-speed");
              setYPos(250);
              setLast(null);
            }}
          />
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
            !last
              ? "bg-navy/5 text-navy/55"
              : last.ok
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-700"
          }`}
        >
          {last
            ? `${last.dir} (${last.dy > 0 ? `+${last.dy}` : last.dy}) → ${last.dy < 0 ? "Climbed ↑" : "Dropped ↓"}`
            : "Top = 0 · Bottom = 500"}
        </span>
      </div>

      {/* Center: Compact Sky + UP/DOWN Controls */}
      <div className="flex items-center gap-3">
        <div className="relative h-28 flex-1 overflow-hidden rounded-xl border border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100">
          <span className="pointer-events-none absolute left-2 top-1.5 rounded bg-white/80 px-1.5 py-0.5 text-[9px] font-black text-sky-900">
            0 (Top)
          </span>
          <span className="pointer-events-none absolute bottom-1.5 left-2 rounded bg-white/80 px-1.5 py-0.5 text-[9px] font-black text-sky-900">
            500 (Bottom)
          </span>
          <motion.div
            animate={{ top: `${Math.max(18, Math.min(82, percentTop))}%` }}
            transition={{ type: "spring", stiffness: 280, damping: 20 }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex items-center gap-1 rounded-xl bg-gradient-to-br from-[#F4711C] to-[#FFC93C] px-2.5 py-1 shadow-sm">
              <span className="text-base">🪁</span>
              <span className="font-mono text-[11px] font-black text-navy">y={yPos}</span>
            </div>
          </motion.div>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => move("UP")}
            className="cursor-pointer rounded-xl bg-primary px-3.5 py-2 text-xs font-black text-white shadow-xs transition-transform active:scale-95"
          >
            ▲ UP
          </button>
          <button
            type="button"
            onClick={() => move("DOWN")}
            className="cursor-pointer rounded-xl bg-navy/10 px-3.5 py-2 text-xs font-black text-navy transition-colors hover:bg-navy/15 active:scale-95"
          >
            ▼ DOWN
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 2 — Variables & Assignment
 * ========================================================================== */
function VariableToy() {
  const [step, setStep] = useState<0 | 1 | 5>(0);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<{ before: number; after: number } | null>(null);

  const collect = () => {
    const after = score + step;
    setLast({ before: score, after });
    setScore(after);
  };

  const pickStep = (next: 0 | 1 | 5) => {
    setStep(next);
    setScore(0);
    setLast(null);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-navy/10 bg-[#F9F8FF] p-3.5">
      {/* Top: Interactive Block + Single Live Equation Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#0284C7] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-xs">
          <span>change score by</span>
          <InlineBlockPicker
            options={[0, 1, 5] as const}
            value={step}
            goodValue={1}
            onChange={pickStep}
          />
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-black ${
            step === 1
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-900"
          }`}
        >
          {last
            ? `${last.before} + ${step} → ${last.after}`
            : step === 0
              ? "Stuck at 0"
              : `+${step} per coin`}
        </span>
      </div>

      {/* Center: Clean Score Counter + Grab Coin Button */}
      <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-2xs ring-1 ring-navy/5">
        <div className="flex items-center gap-3">
          <motion.div
            key={score}
            initial={{ scale: 0.88 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 18 }}
            className="flex h-12 w-14 flex-col items-center justify-center rounded-xl border-2 border-amber-300 bg-amber-50/70"
          >
            <span className="text-[8px] font-black uppercase tracking-wider text-amber-700">
              Score
            </span>
            <span className="font-display text-xl font-black leading-none text-navy">
              {score}
            </span>
          </motion.div>
          <p className="text-xs font-bold text-navy/65">
            {step === 0
              ? "Adding 0 leaves score frozen."
              : step === 1
                ? "Each coin adds +1 to score!"
                : "Too much — mission expects +1."}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {score > 0 && (
            <button
              type="button"
              onClick={() => {
                setScore(0);
                setLast(null);
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-navy/5 text-navy/55 hover:bg-navy/10 hover:text-navy"
              aria-label="Reset score"
              title="Reset"
            >
              <RotateCcw size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={collect}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFC93C] px-3.5 py-2.5 font-display text-xs font-black text-navy shadow-xs transition-transform hover:brightness-105 active:scale-95"
          >
            <Coins size={15} />
            + Coin
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 3 — Conditionals & Boolean Logic
 * ========================================================================== */
function ConditionToy() {
  const [touching, setTouching] = useState(true);
  const [shielded, setShielded] = useState(false);
  const [cond, setCond] = useState<"!isColliding" | "isColliding && !shielded">("!isColliding");

  const losesLife = cond === "!isColliding" ? !touching : touching && !shielded;
  const expected = touching && !shielded;
  const matchesGoal = losesLife === expected;

  return (
    <div className="space-y-3 rounded-2xl border border-navy/10 bg-[#F7F9FF] p-3.5">
      {/* Top: Interactive Control Block + Result Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-xs">
          <span>if</span>
          <InlineBlockPicker
            options={["!isColliding", "isColliding && !shielded"] as const}
            value={cond}
            goodValue="isColliding && !shielded"
            onChange={setCond}
          />
          <span>then</span>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
            matchesGoal ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
          }`}
        >
          {matchesGoal ? "Correct ✓" : "Backwards ✕"}
        </span>
      </div>

      {/* Center: Compact Visual + Two Switches */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-2xs ring-1 ring-navy/5">
        <div className="flex items-center gap-2">
          <span className="text-xl">{shielded ? "🛡️🪁" : "🪁"}</span>
          <span className="text-xs font-black text-navy/35">{touching ? "💥" : "···"}</span>
          <span className="text-xl">🪨</span>
          <span
            className={`ml-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${
              losesLife ? "bg-rose-500 text-white" : "bg-emerald-500 text-white"
            }`}
          >
            {losesLife ? "Lose 1 Life" : "Safe"}
          </span>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTouching((v) => !v)}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-black transition-colors ${
              touching ? "bg-rose-100 text-rose-800" : "bg-navy/5 text-navy/65"
            }`}
          >
            Hit: {touching ? "YES" : "NO"}
          </button>
          <button
            type="button"
            onClick={() => setShielded((v) => !v)}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-black transition-colors ${
              shielded ? "bg-turquoise/25 text-[#0E6D5A]" : "bg-navy/5 text-navy/65"
            }`}
          >
            Shield: {shielded ? "ON" : "OFF"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 4 — Loops & Counter Stepping
 * ========================================================================== */
function LoopToy() {
  const [limit, setLimit] = useState<1 | 3 | 5>(1);
  const [spawned, setSpawned] = useState<number>(1);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (spawned >= limit) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setSpawned((n) => n + 1), 220);
    return () => clearTimeout(t);
  }, [running, spawned, limit]);

  const runWith = (nextLimit: 1 | 3 | 5) => {
    setLimit(nextLimit);
    setSpawned(0);
    setRunning(true);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-navy/10 bg-[#F4FBF8] p-3.5">
      {/* Top: Interactive Loop Block + Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#059669] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-xs">
          <span>repeat while i &lt;</span>
          <InlineBlockPicker
            options={[1, 3, 5] as const}
            value={limit}
            goodValue={5}
            onChange={runWith}
          />
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
            limit === 5 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
          }`}
        >
          {spawned} / 5 obstacles
        </span>
      </div>

      {/* Center: 5 Visual Wave Slots + Replay Button */}
      <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-2xs ring-1 ring-navy/5">
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((slot) => {
            const active = slot <= spawned;
            return (
              <motion.div
                key={`${limit}-${slot}-${active}`}
                initial={active ? { scale: 0.6, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 text-sm font-black ${
                  active
                    ? "border-emerald-300 bg-emerald-50 text-navy"
                    : "border-dashed border-navy/15 bg-navy/[0.02] text-navy/25"
                }`}
              >
                {active ? "🌩️" : slot}
              </motion.div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => runWith(limit)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-black text-white shadow-xs active:scale-95"
        >
          <Play size={11} fill="currentColor" />
          Run
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * MISSION 5 — Functions & Return Values
 * ========================================================================== */
function FunctionToy() {
  const [shieldActive, setShieldActive] = useState(true);
  const [retMode, setRetMode] = useState<"false" | "true" | "blockDamage">("false");

  const blocksHit = retMode === "false" ? false : retMode === "true" ? true : shieldActive;
  const works = retMode === "blockDamage";

  return (
    <div className="space-y-3 rounded-2xl border border-navy/10 bg-[#FDF7FB] p-3.5">
      {/* Top: Interactive Return Block + Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#BE185D] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-xs">
          <span>return</span>
          <InlineBlockPicker
            options={["false", "true", "blockDamage"] as const}
            value={retMode}
            goodValue="blockDamage"
            onChange={setRetMode}
          />
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
            works ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
          }`}
        >
          {works ? "Matches shield ✓" : retMode === "true" ? "Always invincible ✕" : "Always fails ✕"}
        </span>
      </div>

      {/* Center: Shield Input → Output */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 shadow-2xs ring-1 ring-navy/5">
        <button
          type="button"
          onClick={() => setShieldActive((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-colors ${
            shieldActive
              ? "bg-turquoise/25 text-[#0E6D5A]"
              : "bg-navy/10 text-navy/70"
          }`}
        >
          <Shield size={13} />
          Shield: {shieldActive ? "ON" : "OFF"}
        </button>

        <span className="text-xs font-black text-navy/30">→</span>

        <span
          className={`rounded-full px-3 py-1 text-xs font-black ${
            blocksHit ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
          }`}
        >
          {blocksHit ? "Damage Blocked ✓" : "Crash 💥"}
        </span>
      </div>
    </div>
  );
}
