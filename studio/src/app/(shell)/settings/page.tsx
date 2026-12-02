"use client";

import { Blocks, FileCode2, Volume2, VolumeX, Sparkles, Zap } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { StudentAvatar, AVATAR_KEYS } from "@/components/artwork";
import { ProgressBar, SectionTitle } from "@/components/ui";
import { conceptLabels } from "@/lib/game-data";

export default function SettingsPage() {
  const { settings, updateSettings, student, completedCount, levelInfo, conceptMastery } =
    useProgress();

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl sm:text-3xl">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-navy/60">
          Make ILMUplay yours. No passwords, no fuss — this is your demo
          profile.
        </p>
      </header>

      {/* Profile card */}
      <section className="card flex flex-col items-center gap-5 p-6 sm:flex-row sm:items-start">
        <StudentAvatar avatar={settings.avatar} size={84} ring={false} />
        <div className="flex-1">
          <label htmlFor="displayName" className="text-xs font-bold uppercase tracking-wide text-navy/50">
            Display name
          </label>
          <input
            id="displayName"
            className="input mt-1.5 max-w-xs"
            value={settings.displayName}
            onChange={(e) => updateSettings({ displayName: e.target.value })}
            maxLength={24}
          />
          <div className="mt-4">
            <p className="text-xs font-bold uppercase tracking-wide text-navy/50">
              Choose your avatar
            </p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
              {AVATAR_KEYS.map((key) => (
                <button
                  key={key}
                  role="radio"
                  aria-checked={settings.avatar === key}
                  aria-label={`${key} avatar`}
                  onClick={() => updateSettings({ avatar: key })}
                  className={`rounded-2xl p-1.5 transition-all ${
                    settings.avatar === key
                      ? "bg-primary-light ring-2 ring-primary"
                      : "hover:bg-lavender-light"
                  }`}
                >
                  <StudentAvatar avatar={key} size={44} ring={false} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section>
        <SectionTitle>Preferences</SectionTitle>
        <div className="card divide-y divide-navy/5">
          {/* Editor mode */}
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <Blocks size={18} className="text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-navy">Preferred editor</p>
                <p className="text-xs text-navy/50">
                  Opens first when you enter the Studio.
                </p>
              </div>
            </div>
            <div
              role="radiogroup"
              aria-label="Preferred editor mode"
              className="flex rounded-2xl bg-navy/5 p-1"
            >
              {(["blocks", "text"] as const).map((mode) => (
                <button
                  key={mode}
                  role="radio"
                  aria-checked={settings.preferredEditor === mode}
                  onClick={() => updateSettings({ preferredEditor: mode })}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    settings.preferredEditor === mode
                      ? "bg-white text-primary shadow-soft"
                      : "text-navy/50"
                  }`}
                >
                  {mode === "blocks" ? (
                    <Blocks size={13} aria-hidden="true" />
                  ) : (
                    <FileCode2 size={13} aria-hidden="true" />
                  )}
                  {mode === "blocks" ? "Blocks" : "Text"}
                </button>
              ))}
            </div>
          </div>

          {/* Sound */}
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <Volume2 size={18} className="text-primary" aria-hidden="true" />
              ) : (
                <VolumeX size={18} className="text-navy/40" aria-hidden="true" />
              )}
              <div>
                <p className="text-sm font-bold text-navy">Sound effects</p>
                <p className="text-xs text-navy/50">
                  Coin chimes and success fanfares.
                </p>
              </div>
            </div>
            <button
              role="switch"
              aria-checked={settings.soundEnabled}
              aria-label="Sound effects"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`h-7 w-12 rounded-full transition-colors ${
                settings.soundEnabled ? "bg-success" : "bg-navy/15"
              }`}
            >
              <span
                className={`block h-5 w-5 translate-y-1 rounded-full bg-white transition-transform ${
                  settings.soundEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Animations */}
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <Sparkles size={18} className="text-lavender" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-navy">Animations</p>
                <p className="text-xs text-navy/50">
                  Flying kites and celebratory pops.
                </p>
              </div>
            </div>
            <button
              role="switch"
              aria-checked={settings.animationsEnabled}
              aria-label="Animations"
              onClick={() =>
                updateSettings({ animationsEnabled: !settings.animationsEnabled })
              }
              className={`h-7 w-12 rounded-full transition-colors ${
                settings.animationsEnabled ? "bg-success" : "bg-navy/15"
              }`}
            >
              <span
                className={`block h-5 w-5 translate-y-1 rounded-full bg-white transition-transform ${
                  settings.animationsEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Learning summary */}
      <section>
        <SectionTitle>Learning Progress Summary</SectionTitle>
        <div className="card p-5">
          <div className="flex flex-wrap gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-light px-3 py-1.5 text-xs font-bold text-[#C77A1D]">
              <Zap size={13} fill="currentColor" aria-hidden="true" />
              {student.xp} XP
            </span>
            <span className="rounded-full bg-lavender-light px-3 py-1.5 text-xs font-bold text-primary">
              {levelInfo.current}
            </span>
            <span className="rounded-full bg-success-light px-3 py-1.5 text-xs font-bold text-success">
              {completedCount} missions completed
            </span>
          </div>
          <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {(Object.keys(conceptMastery) as Array<keyof typeof conceptMastery>).map(
              (concept) => (
                <ProgressBar
                  key={concept}
                  percent={conceptMastery[concept]}
                  label={conceptLabels[concept]}
                  color={conceptMastery[concept] === 100 ? "success" : "primary"}
                />
              )
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
