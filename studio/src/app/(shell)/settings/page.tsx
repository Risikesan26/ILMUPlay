"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Blocks,
  Check,
  Code2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { StudentAvatar, AVATAR_KEYS, AVATAR_META, XpCoin } from "@/components/artwork";

export default function SettingsPage() {
  const { student, levelInfo, completedCount, settings, updateSettings, resetAllProgress } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* ===== Hero Player Card Banner ===== */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-[2rem] border-2 border-white/10 bg-adventure-navy p-6 text-white shadow-[var(--shadow-game)] sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{
            background:
              "radial-gradient(75% 95% at 95% 0%, rgba(43,191,163,0.32) 0%, transparent 58%), radial-gradient(65% 90% at 5% 100%, rgba(109,74,255,0.35) 0%, transparent 60%)",
          }}
        />

        <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          {/* Framed Live Avatar */}
          <motion.div
            key={settings.avatar}
            initial={{ scale: 0.88, rotate: -4 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 18 }}
            className="relative shrink-0"
          >
            <div className="rounded-full bg-gradient-to-br from-[#FFC93C] via-[#F4711C] to-[#6D4AFF] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.4)]">
              <div className="rounded-full bg-[#1B1F47] p-1">
                <StudentAvatar avatar={settings.avatar} size={96} ring={false} />
              </div>
            </div>
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFC93C] px-2.5 py-0.5 font-display text-[10px] font-black uppercase tracking-wider text-[#1B2440] shadow">
              {AVATAR_META[settings.avatar]?.label ?? "Hero"}
            </span>
          </motion.div>

          {/* Identity & Stats */}
          <div className="flex-1 text-center sm:text-left">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-turquoise">
              <User size={12} aria-hidden="true" />
              Coder Profile &amp; Settings
            </p>
            <h1 className="mt-2 font-display text-3xl font-black text-white sm:text-4xl">
              {settings.displayName.trim() || "Young Coder"}
            </h1>
            <p className="mt-1 text-sm font-semibold text-white/70">
              Customise your hero avatar, coding workspace, and sound settings.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-extrabold text-white">
                <Sparkles size={13} className="text-[#FFC93C]" aria-hidden="true" />
                {levelInfo.current}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sunshine/35 bg-sunshine/15 px-3.5 py-1 text-xs font-extrabold text-[#FFE58F]">
                <XpCoin size={14} />
                {student.xp} XP
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-turquoise/35 bg-turquoise/15 px-3.5 py-1 text-xs font-extrabold text-turquoise">
                <Trophy size={13} aria-hidden="true" />
                {completedCount}/5 Missions
              </span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ===== Identity & Avatar Customiser ===== */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="rounded-[2rem] border-2 border-navy/10 bg-white p-6 shadow-[0_14px_34px_rgba(27,36,64,0.07)] sm:p-7"
      >
        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.45fr]">
          {/* Display Name */}
          <div className="flex flex-col justify-between rounded-3xl border border-navy/10 bg-cream-paper/70 p-5">
            <div>
              <label
                htmlFor="displayName"
                className="font-display text-sm font-black uppercase tracking-wider text-navy"
              >
                Your Coder Name
              </label>
              <p className="mt-1 text-xs font-semibold text-navy/55">
                Shown on your Studio badge and mission log.
              </p>
              <input
                id="displayName"
                className="input mt-3 !rounded-2xl !bg-white !py-3 font-display text-base font-bold text-navy"
                value={settings.displayName}
                onChange={(e) => updateSettings({ displayName: e.target.value })}
                placeholder="Enter your name…"
                maxLength={24}
              />
            </div>
            <p className="mt-3 text-right text-[11px] font-bold text-navy/45">
              {settings.displayName.length}/24 characters
            </p>
          </div>

          {/* Avatar Picker Grid */}
          <div>
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-black uppercase tracking-wider text-navy">
                Choose Your Hero Avatar
              </p>
              <span className="text-xs font-bold text-primary">
                {AVATAR_KEYS.length} characters
              </span>
            </div>

            <div
              className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6"
              role="radiogroup"
              aria-label="Avatar"
            >
              {AVATAR_KEYS.map((key) => {
                const selected = settings.avatar === key;
                const meta = AVATAR_META[key];
                return (
                  <motion.button
                    key={key}
                    type="button"
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${meta.label} avatar`}
                    onClick={() => updateSettings({ avatar: key })}
                    className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 p-3 transition-colors ${
                      selected
                        ? "border-primary bg-primary-light/70 shadow-[0_8px_20px_rgba(40,85,232,0.18)]"
                        : "border-navy/10 bg-white hover:border-primary/35 hover:bg-lavender-light/50"
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                    <StudentAvatar avatar={key} size={56} ring={false} />
                    <span
                      className={`font-display text-xs font-extrabold ${
                        selected ? "text-primary" : "text-navy/75"
                      }`}
                    >
                      {meta.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.section>

      {/* ===== Two-Column Preferences ===== */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Coding Workspace Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="rounded-[2rem] border-2 border-navy/10 bg-white p-6 shadow-[0_14px_34px_rgba(27,36,64,0.07)]"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Code2 size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-black text-navy">Coding Workspace</h2>
              <p className="text-xs font-semibold text-navy/55">
                Pick which mode opens first — switch between Block Coding &amp; JavaScript anytime.
              </p>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Preferred editor mode"
            className="mt-5 grid grid-cols-2 gap-3"
          >
            {(
              [
                {
                  mode: "blocks" as const,
                  title: "Block Coding",
                  desc: "Visual snap blocks — master logic clearly",
                  Icon: Blocks,
                },
                {
                  mode: "text" as const,
                  title: "JavaScript",
                  desc: "Text code editor — write & edit JS directly",
                  Icon: Code2,
                },
              ]
            ).map(({ mode, title, desc, Icon }) => {
              const active = settings.preferredEditor === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateSettings({ preferredEditor: mode })}
                  className={`flex cursor-pointer flex-col items-start rounded-2xl border-2 p-4 text-left transition-all ${
                    active
                      ? "border-primary bg-primary-light/60 shadow-sm"
                      : "border-navy/10 bg-cream-paper/40 hover:border-primary/30"
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      active ? "bg-primary text-white" : "bg-white text-navy/60"
                    }`}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="mt-3 font-display text-sm font-black text-navy">
                    {title}
                  </span>
                  <span className="mt-0.5 text-xs font-medium text-navy/55">
                    {desc}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.section>

        {/* Sound & Animations Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.14 }}
          className="flex flex-col justify-between rounded-[2rem] border-2 border-navy/10 bg-white p-6 shadow-[0_14px_34px_rgba(27,36,64,0.07)]"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-tangerine/15 text-tangerine-deep">
              <SlidersHorizontal size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-black text-navy">Audio &amp; Motion</h2>
              <p className="text-xs font-semibold text-navy/55">
                Tune sound effects and playful animations.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {/* Sound toggle */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-navy/10 bg-cream-paper/50 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-primary shadow-xs">
                  {settings.soundEnabled ? (
                    <Volume2 size={18} aria-hidden="true" />
                  ) : (
                    <VolumeX size={18} className="text-navy/40" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-navy">Sound Effects</p>
                  <p className="text-xs font-medium text-navy/55">Coin chimes &amp; victory fanfare</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.soundEnabled}
                aria-label="Sound effects"
                onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${
                  settings.soundEnabled ? "bg-success" : "bg-navy/15"
                }`}
              >
                <span
                  className={`block h-5 w-5 translate-y-1 rounded-full bg-white shadow transition-transform ${
                    settings.soundEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {/* Animations toggle */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-navy/10 bg-cream-paper/50 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#6D4AFF] shadow-xs">
                  <Sparkles size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-navy">Animations</p>
                  <p className="text-xs font-medium text-navy/55">Bouncy cards &amp; celebratory pops</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.animationsEnabled}
                aria-label="Animations"
                onClick={() => updateSettings({ animationsEnabled: !settings.animationsEnabled })}
                className={`h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${
                  settings.animationsEnabled ? "bg-success" : "bg-navy/15"
                }`}
              >
                <span
                  className={`block h-5 w-5 translate-y-1 rounded-full bg-white shadow transition-transform ${
                    settings.animationsEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ===== Local Progress Reset Bar ===== */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border-2 border-navy/10 bg-white px-6 py-4 shadow-xs">
        <div>
          <p className="font-display text-sm font-extrabold text-navy">
            Want a fresh start on Studio?
          </p>
          <p className="text-xs font-medium text-navy/55">
            Clears Studio mission XP and badges locally. (Use &ldquo;Redo All Tasks&rdquo; in Connect Go to reset your phone too.)
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-extrabold text-red-700 transition-colors hover:bg-red-100"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Studio Progress
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetAllProgress();
                setConfirmReset(false);
              }}
              className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="cursor-pointer rounded-xl bg-navy/5 px-3.5 py-2 text-xs font-bold text-navy/70 hover:bg-navy/10"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
