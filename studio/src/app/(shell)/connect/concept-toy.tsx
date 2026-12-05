"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Coins, Play, Shield, Sparkles } from "lucide-react";

// ---------------------------------------------------------------------------
// ConceptToy — 5-second interactive visual mini-toys (one per mission).
// Kids PLAY with the concept visually before editing blocks — zero walls of
// text, instant "aha!" moment for ages 9–15.
// ---------------------------------------------------------------------------

export function ConceptToy({ mission }: { mission: string }) {
  if (mission === "m1") return <MovementToy />;
  if (mission === "m2") return <VariableToy />;
  if (mission === "m3") return <ConditionToy />;
  if (mission === "m4") return <LoopToy />;
  return <FunctionToy />;
}

/** Mission 1: Interactive Kite on a y-coordinate sky! */
function MovementToy() {
  const [fixed, setFixed] = useState(false);
  const [kiteY, setKiteY] = useState(50); // 15 (top) .. 85 (bottom)
  const [note, setNote] = useState("Tap ▲ UP to test the kite!");

  const pressUp = () => {
    if (!fixed) {
      setKiteY((y) => Math.min(82, y + 16));
      setNote("Oops! +speed pushed it DOWN ↓");
    } else {
      setKiteY((y) => Math.max(16, y - 16));
      setNote("Nice! -speed lifted it UP ↑");
    }
  };

  const pressDown = () => {
    if (!fixed) {
      setKiteY((y) => Math.max(16, y - 16));
      setNote("Whoa! -speed pushed it UP ↑");
    } else {
      setKiteY((y) => Math.min(82, y + 16));
      setNote("Smooth! +speed moved it DOWN ↓");
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative h-36 overflow-hidden rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100">
        {/* Coordinate labels */}
        <span className="absolute left-2.5 top-2 rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-black text-sky-900">
          y = 0 (Top)
        </span>
        <span className="absolute bottom-2 left-2.5 rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-black text-emerald-900">
          y = 540 (Bottom)
        </span>

        {/* Animated Wau Kite */}
        <motion.div
          animate={{ top: `${kiteY}%` }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F4711C] to-[#FFC93C] text-xl shadow-md">
            🪁
          </div>
        </motion.div>

        {/* Live reaction pill */}
        <span
          className={`absolute right-2.5 top-2 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-xs ${
            fixed ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
          }`}
        >
          {note}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={pressUp}
            className="cursor-pointer rounded-xl bg-primary px-3.5 py-2 text-xs font-black text-white shadow-sm transition-transform active:scale-95"
          >
            ▲ Press UP
          </button>
          <button
            type="button"
            onClick={pressDown}
            className="cursor-pointer rounded-xl bg-navy/10 px-3.5 py-2 text-xs font-black text-navy transition-transform active:scale-95 hover:bg-navy/15"
          >
            ▼ Press DOWN
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setFixed((v) => !v);
            setKiteY(50);
            setNote(!fixed ? "Now tap ▲ UP — it's flipped!" : "Back to buggy mode!");
          }}
          className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
            fixed
              ? "bg-emerald-100 text-emerald-800"
              : "bg-tangerine/15 text-tangerine-deep hover:bg-tangerine/25"
          }`}
        >
          {fixed ? "Mode: Fixed (-speed)" : "Try Flipping Sign →"}
        </button>
      </div>
    </div>
  );
}

/** Mission 2: Interactive Score Variable Box! */
function VariableToy() {
  const [step, setStep] = useState<0 | 1>(0);
  const [score, setScore] = useState(0);
  const [pop, setPop] = useState(0);

  const collect = () => {
    setScore((s) => s + step);
    setPop((p) => p + 1);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 p-4">
        <div className="flex items-center gap-3">
          <motion.div
            key={pop}
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 16 }}
            className="flex h-16 w-20 flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-white shadow-sm"
          >
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-600">
              score
            </span>
            <span className="font-display text-2xl font-black text-navy">
              {score}
            </span>
          </motion.div>
          <div>
            <p className="font-mono text-xs font-black text-navy">
              score += {step};
            </p>
            <p className="mt-0.5 text-xs font-semibold text-navy/65">
              {step === 0
                ? "Adding 0 keeps the box stuck!"
                : "Every coin adds +1 into the box!"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={collect}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FFC93C] px-4 py-3 font-display text-xs font-black text-navy shadow-md transition-transform hover:scale-105 active:scale-95"
        >
          <Coins size={16} /> Grab Coin!
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-navy/60">Test adding:</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setStep(0); setScore(0); }}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold ${
              step === 0 ? "bg-amber-400 text-navy" : "bg-navy/5 text-navy/60"
            }`}
          >
            Buggy (+0)
          </button>
          <button
            type="button"
            onClick={() => { setStep(1); setScore(0); }}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold ${
              step === 1 ? "bg-emerald-500 text-white" : "bg-navy/5 text-navy/60"
            }`}
          >
            Fixed (+1)
          </button>
        </div>
      </div>
    </div>
  );
}

/** Mission 3: Interactive Collision Gate! */
function ConditionToy() {
  const [touching, setTouching] = useState(true);
  const [fixed, setFixed] = useState(false);

  const losesLife = fixed ? touching : !touching;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-purple-200 bg-lavender-light/60 p-4">
        <div className="flex items-center gap-2 text-2xl">
          <span>🪁</span>
          <span className="text-sm font-black text-navy/40">
            {touching ? "💥" : "···"}
          </span>
          <span>🪨</span>
        </div>

        <div className="text-right">
          <span
            className={`inline-block rounded-full px-3 py-1 font-display text-xs font-black ${
              losesLife ? "bg-rose-500 text-white" : "bg-emerald-500 text-white"
            }`}
          >
            {losesLife ? "Lose 1 Life ♥" : "Safe (No Damage)"}
          </span>
          <p className="mt-1 font-mono text-[11px] font-bold text-navy/70">
            {fixed ? "if (isColliding)" : "if (!isColliding) ← backwards!"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setTouching((v) => !v)}
          className="cursor-pointer rounded-xl bg-primary px-3.5 py-2 text-xs font-black text-white"
        >
          {touching ? "Move Away from Rock" : "Crash Into Rock 💥"}
        </button>

        <button
          type="button"
          onClick={() => setFixed((v) => !v)}
          className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold ${
            fixed ? "bg-emerald-100 text-emerald-800" : "bg-tangerine/15 text-tangerine-deep"
          }`}
        >
          {fixed ? "Fixed: Remove !" : "Try Removing ! →"}
        </button>
      </div>
    </div>
  );
}

/** Mission 4: Interactive Loop Spawner! */
function LoopToy() {
  const [count, setCount] = useState<1 | 5>(1);
  const [runKey, setRunKey] = useState(0);

  return (
    <div className="space-y-3">
      <div className="flex min-h-[5.5rem] items-center justify-between gap-3 rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-sky-50 to-emerald-50 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: count }).map((_, i) => (
            <motion.div
              key={`${runKey}-${count}-${i}`}
              initial={{ scale: 0, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ delay: i * 0.08, type: "spring", stiffness: 320, damping: 18 }}
              className="flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-white shadow-sm ring-2 ring-emerald-300"
            >
              <span className="text-base">🌩️</span>
              <span className="font-mono text-[9px] font-black text-navy/60">#{i + 1}</span>
            </motion.div>
          ))}
        </div>

        <span className="shrink-0 rounded-full bg-white px-3 py-1 font-display text-xs font-black text-navy shadow-xs">
          {count} / 5
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setCount(1); setRunKey((k) => k + 1); }}
            className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold ${
              count === 1 ? "bg-amber-400 text-navy" : "bg-navy/5 text-navy/60"
            }`}
          >
            repeat 1× (Bug)
          </button>
          <button
            type="button"
            onClick={() => { setCount(5); setRunKey((k) => k + 1); }}
            className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold ${
              count === 5 ? "bg-emerald-500 text-white" : "bg-navy/5 text-navy/60"
            }`}
          >
            repeat 5× (Fixed)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-black text-white"
        >
          <Play size={12} fill="currentColor" /> Replay
        </button>
      </div>
    </div>
  );
}

/** Mission 5: Interactive Shield Function Return! */
function FunctionToy() {
  const [shieldOn, setShieldOn] = useState(true);
  const [fixed, setFixed] = useState(false);

  const blocked = fixed ? shieldOn : false;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ scale: shieldOn ? [1, 1.06, 1] : 1 }}
            transition={{ repeat: shieldOn ? Infinity : 0, duration: 1.6 }}
            className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${
              shieldOn ? "bg-turquoise/30 ring-2 ring-turquoise" : "bg-navy/10"
            }`}
          >
            {shieldOn ? "🛡️" : "🪁"}
          </motion.div>
          <div>
            <p className="font-mono text-xs font-black text-navy">
              return {fixed ? "shieldActive" : "false"};
            </p>
            <p className="text-xs font-semibold text-navy/65">
              {blocked ? "Shield bounces the obstacle away! ✨" : "Ouch — hit got through! 💥"}
            </p>
          </div>
        </div>

        <Sparkles
          size={18}
          className={blocked ? "text-emerald-500" : "text-navy/20"}
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShieldOn((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black ${
            shieldOn ? "bg-turquoise text-navy" : "bg-navy/10 text-navy"
          }`}
        >
          <Shield size={13} /> Shield: {shieldOn ? "ON" : "OFF"}
        </button>

        <button
          type="button"
          onClick={() => setFixed((v) => !v)}
          className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold ${
            fixed ? "bg-emerald-100 text-emerald-800" : "bg-tangerine/15 text-tangerine-deep"
          }`}
        >
          {fixed ? "Fixed: return shieldActive" : "Try Returning shieldActive →"}
        </button>
      </div>
    </div>
  );
}
