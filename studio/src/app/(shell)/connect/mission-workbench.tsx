"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  Check,
  Code2,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import MissionBlocks, { blockValues } from "./mission-blocks";
import { ForensicTrace } from "./forensic-trace";
import { MentorLesson } from "./mentor-lesson";
import { MentorChatPanel } from "./mentor-chat-panel";
import { exchange, draftKey, type Pair, type SessionState, type BugBrief } from "./session";
import { getMission } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { useLearning } from "@/lib/learning-analytics";

// ---------------------------------------------------------------------------
// MissionWorkbench — playful game-HUD bug-fixing workspace for ages 9–15.
// ---------------------------------------------------------------------------

const lessonDoneKey = (bugId: string) => `ilmuplay-studio-session:lesson:${bugId}`;

export function MissionWorkbench({
  pair,
  state,
  bug,
  onRedoAll,
}: {
  pair: Pair;
  state: SessionState;
  bug: BugBrief;
  onRedoAll?: () => void;
}) {
  const learning = useLearning();
  const { completedCount } = useProgress();
  const [lessonStage, setLessonStage] = useState(() => {
    if (typeof window === "undefined") return false;
    return !sessionStorage.getItem(lessonDoneKey(bug.id)) && !state.result?.passed;
  });

  const reportLearning = useCallback(
    (event: { type: string; mission: string; correct?: boolean; detail?: string }) => {
      void exchange({ action: "learning", token: pair.token, event }).catch(() => undefined);
    },
    [pair.token]
  );

  useEffect(() => {
    learning.recordConceptIntroduced(bug.mission);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bug.mission]);

  const startDebugging = useCallback(() => {
    try {
      sessionStorage.setItem(lessonDoneKey(bug.id), "1");
    } catch {
      // sessionStorage can throw in private mode
    }
    setLessonStage(false);
  }, [bug.id]);

  const [code, setCode] = useState(() => sessionStorage.getItem(draftKey(bug.id)) ?? bug.starter);
  const [attempts, setAttempts] = useState(0);
  const [attemptEvent, setAttemptEvent] = useState<"failed" | "solved" | null>(null);
  const updateCode = useCallback((source: string) => {
    setCode(source);
    sessionStorage.setItem(draftKey(bug.id), source);
  }, [bug.id]);

  const missionNum = Number(bug.mission.slice(1)) || 1;
  const solved = Boolean(state.result?.passed);
  const allTasksCompleted = completedCount >= 5 || (missionNum === 5 && solved);

  const missionBrief = (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-[1.75rem] border-2 border-navy/10 bg-white p-5 shadow-[0_14px_34px_rgba(27,36,64,0.08)] sm:p-6"
    >
      {/* Top accent gradient stripe */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#6D4AFF] via-[#F4711C] to-[#2BBFA3]"
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-primary">
              <Bug size={13} aria-hidden="true" />
              Wau Adventure · Mission {missionNum}
            </span>
            <span className="rounded-full bg-lavender-light px-3 py-1 text-xs font-bold text-primary/80">
              {bug.concept}
            </span>
            {solved && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                <Trophy size={12} aria-hidden="true" /> Bug Fixed!
              </span>
            )}
          </div>

          <h2 className="mt-2 font-display text-2xl font-black text-navy sm:text-3xl">
            {bug.title}
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-navy/65">{bug.objective}</p>
        </div>

        {/* Mission stepper + replay mentor briefing */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5" aria-label={`Mission ${missionNum} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={`flex h-7 w-7 items-center justify-center rounded-full font-display text-xs font-black transition-all ${
                  n === missionNum
                    ? "scale-105 bg-tangerine text-white shadow-[0_4px_12px_rgba(244,113,28,0.4)]"
                    : n < missionNum
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-navy/5 text-navy/35"
                }`}
              >
                {n < missionNum ? <Check size={13} strokeWidth={3} /> : n}
              </span>
            ))}
          </div>
          {!lessonStage && (
            <button
              type="button"
              onClick={() => setLessonStage(true)}
              className="inline-flex items-center gap-1 rounded-full bg-lavender-light px-3 py-1 text-[11px] font-extrabold text-primary transition-colors hover:bg-primary/15"
            >
              <Sparkles size={12} aria-hidden="true" />
              Replay Mentor Intro
            </button>
          )}
        </div>
      </div>

      {/* Bug vs Goal comparison cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-200/70 text-amber-800">
            <AlertTriangle size={16} aria-hidden="true" />
          </span>
          <div className="text-sm">
            <strong className="block font-display text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Bug Spotted
            </strong>
            <p className="mt-0.5 font-medium text-amber-950/85">{bug.observed}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-200/70 text-emerald-800">
            <Target size={16} aria-hidden="true" />
          </span>
          <div className="text-sm">
            <strong className="block font-display text-xs font-extrabold uppercase tracking-wider text-emerald-900">
              Quest Goal
            </strong>
            <p className="mt-0.5 font-medium text-emerald-950/85">{bug.expected}</p>
          </div>
        </div>
      </div>
    </motion.section>
  );

  if (lessonStage) {
    return (
      <div className="space-y-5">
        {missionBrief}
        <MentorLesson bug={bug} ageGroup="9-11" onStartDebugging={startDebugging} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {missionBrief}

      {allTasksCompleted && (
        <motion.section
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative overflow-hidden rounded-[2rem] border-2 border-emerald-300 bg-gradient-to-br from-[#1B1F47] via-[#242A60] to-[#171A3D] p-6 text-white shadow-[0_20px_50px_rgba(27,36,64,0.25)] sm:p-7"
          role="status"
        >
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFE58F] to-[#F4711C] text-[#1B1F47] shadow-lg">
                <Trophy size={28} aria-hidden="true" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  <Sparkles size={12} aria-hidden="true" /> 5 / 5 Missions Complete
                </span>
                <h3 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">
                  You&apos;ve Completed All of Wau Adventure!
                </h3>
                <p className="mt-1 text-sm font-semibold text-white/75">
                  Every single bug is fixed on your phone! Continue to the next game or redo all tasks from Mission 1.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/games" className="btn-adventure px-6 py-3 text-sm font-extrabold">
                Continue to Next Game
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {onRedoAll && (
                <button
                  type="button"
                  onClick={onRedoAll}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-white/20 bg-white/10 px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-white/20"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Redo All Tasks
                </button>
              )}
            </div>
          </div>
        </motion.section>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
        <DebugStage
          pair={pair}
          state={state}
          bug={bug}
          learning={learning}
          reportLearning={reportLearning}
          code={code}
          updateCode={updateCode}
          onAttempt={(passed) => {
            setAttempts((n) => n + 1);
            setAttemptEvent(passed ? "solved" : "failed");
          }}
        />
        <MentorChatPanel
          bug={bug}
          code={code}
          attempts={attempts}
          ageGroup="9-11"
          sessionKey={pair.token}
          attemptEvent={attemptEvent}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DebugStage — Arcade Code Lab (Blocks + JavaScript + Run Code on Go)
// ---------------------------------------------------------------------------

function DebugStage({
  pair, state, bug, learning, reportLearning, code, updateCode, onAttempt,
}: {
  pair: Pair;
  state: SessionState;
  bug: BugBrief;
  learning: ReturnType<typeof useLearning>;
  reportLearning: (event: { type: string; mission: string; correct?: boolean; detail?: string }) => void;
  code: string;
  updateCode: (source: string) => void;
  onAttempt: (passed: boolean) => void;
}) {
  const currentBlocks = blockValues(bug.mission, bug.starter, code);
  const [mode, setMode] = useState(currentBlocks ? "blocks" : "text");
  const [blockVersion, setBlockVersion] = useState(0);
  const [sending, setSending] = useState(false);
  const [previousResultId, setPreviousResultId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [detectivePassed, setDetectivePassed] = useState(Boolean(state.result?.passed));
  const [highlightDetective, setHighlightDetective] = useState(false);
  const update = updateCode;

  useEffect(() => {
    if (state.pending || (state.result && state.result.draftId !== previousResultId)) {
      setSending(false);
    }
  }, [state, previousResultId]);

  const outcomeRelayedFor = useRef<string | undefined>(undefined);
  useEffect(() => {
    const result = state.result;
    if (!result || result.draftId === previousResultId) return;
    if (outcomeRelayedFor.current === result.draftId) return;
    outcomeRelayedFor.current = result.draftId;
    onAttempt(result.passed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.result, previousResultId]);

  const recordCompletion = useProgress().completeMission;
  const recordedFixedFor = useRef<string | undefined>(undefined);
  useEffect(() => {
    const result = state.result;
    if (!result?.passed || result.draftId === previousResultId) return;
    if (recordedFixedFor.current === result.draftId) return;
    recordedFixedFor.current = result.draftId;
    const mission = getMission(`mission-0${bug.mission[1]}`);
    if (!mission) return;
    learning.recordMissionFixed(bug.mission);
    reportLearning({ type: "debugAttempt", mission: bug.mission, correct: true });
    // Ensure Studio progress tallies with Go if earlier missions were solved before pairing
    const num = Number(bug.mission[1]) || 1;
    for (let i = 1; i < num; i += 1) {
      recordCompletion(`mission-0${i}`, {
        missionId: `mission-0${i}`,
        passed: true,
        message: "Synced from ILMUplay Go.",
        testsPassed: 1,
        totalTests: 1,
        nextMissionUnlocked: true,
      });
    }
    recordCompletion(mission.id, {
      missionId: mission.id,
      passed: true,
      message: result.feedback,
      testsPassed: result.passedTests,
      totalTests: result.totalTests,
      nextMissionUnlocked: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.result, bug.mission, previousResultId, reportLearning]);

  async function submit() {
    if (!detectivePassed) {
      setHighlightDetective(true);
      setError("Quick Detective Proof first — tap why this works above, then beam your fix to the console!");
      setTimeout(() => setHighlightDetective(false), 700);
      return;
    }
    setPreviousResultId(state.result?.draftId);
    setSending(true);
    setError("");
    try {
      await exchange({ action: "submit", token: pair.token, bugId: bug.id, source: code });
      learning.recordDebugAttempt(bug.mission);
      reportLearning({ type: "debugAttempt", mission: bug.mission, correct: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send the edit.");
      setSending(false);
    }
  }

  const waiting = sending || state.pending;
  const solved = state.result?.passed;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.05 }}
      className="overflow-hidden rounded-[1.75rem] border-2 border-navy/10 bg-white shadow-[0_14px_34px_rgba(27,36,64,0.08)]"
    >
      {/* Code Lab Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 bg-[#1B1F47] px-5 py-3.5 text-white">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-[#FFC93C]" aria-hidden="true">
            <Code2 size={17} />
          </span>
          <h2 className="font-display text-base font-black tracking-wide text-white">
            {solved ? "Your Working Fix" : "Code Lab"}
          </h2>
          <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white/75 sm:inline">
            wau-adventure.js
          </span>
        </div>

        {/* Segmented Blocks / Text mode switcher */}
        <div className="flex items-center rounded-full border border-white/15 bg-white/10 p-1">
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
              mode === "blocks"
                ? "bg-white text-[#1B1F47] shadow-sm"
                : "text-white/75 hover:text-white"
            }`}
            aria-pressed={mode === "blocks"}
            disabled={solved}
            onClick={() => {
              if (!currentBlocks) {
                setError("This draft contains code outside the guided blocks. Keep editing in Text, or reset to start over in Blocks.");
              } else {
                setError("");
                setMode("blocks");
              }
            }}
          >
            <Puzzle size={13} aria-hidden="true" />
            Blocks
          </button>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
              mode === "text"
                ? "bg-white text-[#1B1F47] shadow-sm"
                : "text-white/75 hover:text-white"
            }`}
            aria-pressed={mode === "text"}
            onClick={() => {
              setError("");
              setMode("text");
            }}
          >
            <Code2 size={13} aria-hidden="true" />
            JavaScript
          </button>
        </div>
      </div>

      {/* Editor Surface */}
      <div className="space-y-4 p-5">
        {mode === "blocks" && currentBlocks && !solved ? (
          <MissionBlocks key={blockVersion} mission={bug.mission} starter={bug.starter} values={currentBlocks} onChange={update} />
        ) : (
          <textarea
            id="ipg-code-editor"
            aria-label="Game code"
            spellCheck={false}
            maxLength={8000}
            readOnly={solved}
            value={code}
            onChange={(event) => update(event.target.value)}
            className="min-h-64 w-full rounded-2xl border-2 border-navy/10 bg-[#121633] p-4 font-mono text-sm leading-6 text-[#E2E8F0] shadow-inner focus:border-primary focus:outline-none"
          />
        )}

        {/* Live 0ms Console X-Ray Trace + X-Ray JS + Detective Proof */}
        <ForensicTrace
          mission={bug.mission}
          code={code}
          solved={Boolean(solved)}
          detectivePassed={detectivePassed}
          highlightDetective={highlightDetective}
          onDetectivePassed={() => {
            setDetectivePassed(true);
            setError("");
            reportLearning({ type: "conceptCheck", mission: bug.mission, correct: true });
          }}
        />

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              className="btn-adventure px-6 py-3 text-sm font-extrabold"
              disabled={waiting || solved || !code.trim() || !state.connected}
              onClick={submit}
              title={!state.connected ? "Go is not responding — reconnect your console to run code" : undefined}
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              {waiting
                ? state.connected ? "Beaming Fix to Console…" : "Waiting for Console…"
                : state.connected
                  ? detectivePassed ? "Beam Fix to Console" : "Verify Proof & Beam Fix"
                  : "Console not connected"}
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-navy/10 bg-navy/[0.03] px-4 py-2.5 text-xs font-extrabold text-navy/70 transition-colors hover:bg-navy/10 hover:text-navy disabled:opacity-40"
              disabled={waiting || solved}
              onClick={() => {
                update(bug.starter);
                setBlockVersion((n) => n + 1);
                setError("");
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset Code
            </button>
          </div>

          {solved && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800">
              <Check size={14} strokeWidth={3} /> Mission Complete
            </span>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        {!state.connected && (
          <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
            Your phone stopped answering. Code you send will only run once ILMUplay Go reconnects.
          </p>
        )}

        {!sending && !state.pending && state.result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-2xl border-2 p-4 text-sm ${
              solved
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
            role="status"
          >
            <div className="flex items-center gap-2 font-display text-base font-black">
              {solved ? (
                <>
                  <Trophy size={18} className="text-emerald-600" aria-hidden="true" />
                  Bug fixed — the game is updated on Go! Keep flying!
                </>
              ) : (
                <>
                  <Sparkles size={18} className="text-amber-600" aria-hidden="true" />
                  Almost there — try another edit!
                </>
              )}
            </div>
            <p className="mt-1 font-medium opacity-85">{state.result.feedback}</p>
            {state.result.totalTests > 0 && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold">
                {state.result.passedTests}/{state.result.totalTests} game tests passed on Go
              </p>
            )}
          </motion.div>
        )}
      </div>
    </motion.section>
  );
}
