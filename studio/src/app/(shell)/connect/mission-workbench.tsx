"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  Check,
  Code2,
  Compass,
  Eye,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";
import MissionBlocks, { MissionBlocksPreview, blockValues } from "./mission-blocks";
import { MentorLesson } from "./mentor-lesson";
import { MentorChatPanel } from "./mentor-chat-panel";
import { ConceptPowerCard, getConceptCard } from "@/components/concept-power-cards";
import { exchange, draftKey, type Pair, type SessionState, type BugBrief } from "./session";
import { getMission } from "@/lib/game-data";
import { diagnoseMissionCode } from "@/lib/mission-guide";
import { useProgress } from "@/lib/progress-store";
import { useLearning } from "@/lib/learning-analytics";

// ---------------------------------------------------------------------------
// MissionWorkbench — Clean, zero-scroll 2-step flow for ages 9–15:
//   Step 1: MentorLesson (talking avatar + 5-second interactive ConceptToy)
//   Step 2: Compact Quest Strip + Clean Code Lab (Blocks/JS) + Mentor Buddy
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
  const [editorMode, setEditorMode] = useState<"blocks" | "text">("blocks");
  const [spotlightActive, setSpotlightActive] = useState(false);
  const [spotlightBlockIds, setSpotlightBlockIds] = useState<string[]>([]);
  const [guideTrigger, setGuideTrigger] = useState(0);

  const updateCode = useCallback((source: string) => {
    setCode(source);
    sessionStorage.setItem(draftKey(bug.id), source);
  }, [bug.id]);

  // Reset spotlight when moving to another bug
  useEffect(() => {
    setSpotlightActive(false);
    setSpotlightBlockIds([]);
  }, [bug.id]);

  const handleRequestMentorGuide = useCallback(() => {
    setSpotlightActive(true);
    setGuideTrigger((n) => n + 1);
  }, []);

  const handleSpotlightBlocks = useCallback((blockIds: string[]) => {
    if (blockIds.length === 0) {
      setSpotlightActive(false);
      setSpotlightBlockIds([]);
    } else {
      setSpotlightActive(true);
      setSpotlightBlockIds(blockIds);
    }
  }, []);

  const missionNum = Number(bug.mission.slice(1)) || 1;
  const solved = Boolean(state.result?.passed);
  const allTasksCompleted = completedCount >= 5 || (missionNum === 5 && solved);

  // Compact single-card Quest Strip so everything fits without scrolling
  const missionStrip = (
    <section className="relative overflow-hidden rounded-2xl border-2 border-navy/10 bg-white px-5 py-3.5 shadow-xs">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#6D4AFF] via-[#F4711C] to-[#2BBFA3]"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
            <Bug size={12} aria-hidden="true" />
            Mission {missionNum}/5
          </span>
          <h2 className="font-display text-lg font-black text-navy sm:text-xl">
            {bug.title}
          </h2>
          {solved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
              <Trophy size={11} /> Fixed!
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 sm:flex" aria-label={`Mission ${missionNum} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={`flex h-6 w-6 items-center justify-center rounded-full font-display text-[11px] font-black ${
                  n === missionNum
                    ? "bg-tangerine text-white"
                    : n < missionNum
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-navy/5 text-navy/35"
                }`}
              >
                {n < missionNum ? <Check size={11} strokeWidth={3} /> : n}
              </span>
            ))}
          </div>

          {!lessonStage && (
            <button
              type="button"
              onClick={() => setLessonStage(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-lavender-light px-3 py-1 text-[11px] font-extrabold text-primary hover:bg-primary/15"
            >
              <Sparkles size={12} aria-hidden="true" />
              Play Mini-Toy
            </button>
          )}
        </div>
      </div>

      {/* Compact inline Bug vs Goal pills */}
      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950">
          <AlertTriangle size={14} className="shrink-0 text-amber-600" aria-hidden="true" />
          <span><strong className="font-extrabold">Bug:</strong> {bug.observed}</span>
        </p>
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-950">
          <Target size={14} className="shrink-0 text-emerald-600" aria-hidden="true" />
          <span><strong className="font-extrabold">Goal:</strong> {bug.expected}</span>
        </p>
      </div>
    </section>
  );

  if (lessonStage) {
    return (
      <div className="space-y-4">
        {missionStrip}
        <MentorLesson bug={bug} ageGroup="9-11" onStartDebugging={startDebugging} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {missionStrip}

      {allTasksCompleted && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[1.75rem] border-2 border-emerald-300 bg-gradient-to-br from-[#1B1F47] via-[#242A60] to-[#171A3D] p-5 text-white shadow-lg"
          role="status"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFE58F] to-[#F4711C] text-[#1B1F47]">
                <Trophy size={24} aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-xl font-black text-white sm:text-2xl">
                  You&apos;ve Completed All of Wau Adventure! (5/5)
                </h3>
                <p className="text-xs font-semibold text-white/75">
                  Every bug is fixed on your console! Continue to the next game or redo all tasks.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/games" className="btn-adventure px-5 py-2.5 text-xs font-extrabold sm:text-sm">
                Continue to Next Game <ArrowRight size={15} aria-hidden="true" />
              </Link>
              {onRedoAll && (
                <button
                  type="button"
                  onClick={onRedoAll}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-white/20 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20 sm:text-sm"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Redo All Tasks
                </button>
              )}
            </div>
          </div>
        </motion.section>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[1.55fr_1fr]">
        <DebugStage
          pair={pair}
          state={state}
          bug={bug}
          learning={learning}
          reportLearning={reportLearning}
          code={code}
          updateCode={updateCode}
          spotlightActive={spotlightActive}
          spotlightBlockIds={spotlightBlockIds}
          onRequestMentorGuide={handleRequestMentorGuide}
          onDismissSpotlight={() => setSpotlightActive(false)}
          onModeChange={setEditorMode}
          onAttempt={(passed) => {
            setAttempts((n) => n + 1);
            setAttemptEvent(passed ? "solved" : "failed");
          }}
        />
        <MentorChatPanel
          bug={bug}
          code={code}
          attempts={attempts}
          editorMode={editorMode}
          ageGroup="9-11"
          sessionKey={pair.token}
          attemptEvent={attemptEvent}
          guideTrigger={guideTrigger}
          onSpotlightBlocks={handleSpotlightBlocks}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DebugStage — Clean, Zero-Scroll Code Lab (Blocks + optional Peek JS)
// ---------------------------------------------------------------------------

function DebugStage({
  pair,
  state,
  bug,
  learning,
  reportLearning,
  code,
  updateCode,
  spotlightActive,
  spotlightBlockIds,
  onRequestMentorGuide,
  onDismissSpotlight,
  onModeChange,
  onAttempt,
}: {
  pair: Pair;
  state: SessionState;
  bug: BugBrief;
  learning: ReturnType<typeof useLearning>;
  reportLearning: (event: { type: string; mission: string; correct?: boolean; detail?: string }) => void;
  code: string;
  updateCode: (source: string) => void;
  spotlightActive: boolean;
  spotlightBlockIds: string[];
  onRequestMentorGuide: () => void;
  onDismissSpotlight: () => void;
  onModeChange: (mode: "blocks" | "text") => void;
  onAttempt: (passed: boolean) => void;
}) {
  const { settings, updateSettings, completeMission: recordCompletion } = useProgress();
  const currentBlocks = blockValues(bug.mission, bug.starter, code);
  const [mode, setMode] = useState<"blocks" | "text">(() =>
    settings.preferredEditor === "text" || !currentBlocks ? "text" : "blocks"
  );
  const [peekPartner, setPeekPartner] = useState(false);
  const [blockVersion, setBlockVersion] = useState(0);
  const [sending, setSending] = useState(false);
  const [previousResultId, setPreviousResultId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [showCardModal, setShowCardModal] = useState(false);
  const autoOpenedCardFor = useRef<string | undefined>(undefined);
  const update = updateCode;
  const unlockedCard = getConceptCard(bug.mission);

  const effectiveMode: "blocks" | "text" = mode === "blocks" && currentBlocks ? "blocks" : "text";
  useEffect(() => {
    onModeChange(effectiveMode);
  }, [effectiveMode, onModeChange]);

  const jsDiagnosis = useMemo(
    () => diagnoseMissionCode(bug.mission, code, currentBlocks),
    [bug.mission, code, currentBlocks],
  );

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

  // Automatically pop up the newly unlocked Concept Power Card once per solved mission
  useEffect(() => {
    if (!solved || !unlockedCard) return;
    if (autoOpenedCardFor.current === bug.id) return;
    autoOpenedCardFor.current = bug.id;
    setShowCardModal(true);
  }, [solved, unlockedCard, bug.id]);

  // Allow dismissing the card popup with Escape
  useEffect(() => {
    if (!showCardModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowCardModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCardModal]);

  return (
    <>
    <section className="overflow-hidden rounded-[1.75rem] border-2 border-navy/10 bg-white shadow-[0_12px_28px_rgba(27,36,64,0.08)]">
      {/* Clean Code Lab Header — equal priority for Block Coding & JavaScript */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 bg-[#1B1F47] px-5 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-[#FFC93C]" aria-hidden="true">
            {mode === "blocks" ? <Puzzle size={15} /> : <Code2 size={15} />}
          </span>
          <h2 className="font-display text-sm font-black tracking-wide text-white sm:text-base">
            {solved
              ? mode === "blocks"
                ? "Your Working Blocks"
                : "Your Working JavaScript"
              : "Code Lab"}
          </h2>
        </div>

        <div
          role="group"
          aria-label="Coding mode"
          className="flex items-center rounded-full border border-white/15 bg-white/10 p-0.5"
        >
          <button
            type="button"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
              mode === "blocks" ? "bg-white text-[#1B1F47] shadow-sm" : "text-white/75 hover:text-white"
            }`}
            aria-pressed={mode === "blocks"}
            onClick={() => {
              if (!currentBlocks) {
                setError("This draft has custom JavaScript outside the visual blocks. Keep editing in JavaScript, or click Reset to switch back to Block Coding.");
              } else {
                setError("");
                setPeekPartner(false);
                setMode("blocks");
                updateSettings({ preferredEditor: "blocks" });
              }
            }}
          >
            <Puzzle size={12} aria-hidden="true" />
            Block Coding
          </button>
          <button
            type="button"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
              mode === "text" ? "bg-white text-[#1B1F47] shadow-sm" : "text-white/75 hover:text-white"
            }`}
            aria-pressed={mode === "text"}
            onClick={() => {
              setError("");
              setPeekPartner(false);
              setMode("text");
              updateSettings({ preferredEditor: "text" });
            }}
          >
            <Code2 size={12} aria-hidden="true" />
            JavaScript
          </button>
        </div>
      </div>

      {/* Editor Surface — preserves student's chosen mode (Blocks OR JS) even when solved */}
      <div className="space-y-3.5 p-4 sm:p-5">
        {mode === "blocks" && currentBlocks ? (
          solved ? (
            <MissionBlocksPreview mission={bug.mission} values={currentBlocks} solved />
          ) : (
            <>
              <MissionBlocks
                key={blockVersion}
                mission={bug.mission}
                starter={bug.starter}
                values={currentBlocks}
                onChange={update}
                spotlightActive={spotlightActive}
                spotlightBlockIds={spotlightBlockIds}
                onRequestMentorGuide={onRequestMentorGuide}
                onDismissSpotlight={onDismissSpotlight}
              />
              {peekPartner && (
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 px-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                    <Code2 size={12} aria-hidden="true" />
                    Matching JavaScript
                  </p>
                  <pre className="max-h-36 overflow-auto rounded-xl bg-[#121633] p-3 font-mono text-xs leading-5 text-emerald-200">
                    {code}
                  </pre>
                </div>
              )}
            </>
          )
        ) : (
          <>
            {!solved && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-bold text-navy/60">
                  Edit the JavaScript below, then beam your fix to your console.
                </span>
                <button
                  type="button"
                  onClick={() => (spotlightActive ? onDismissSpotlight() : onRequestMentorGuide())}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black transition-all ${
                    spotlightActive
                      ? "border border-amber-400 bg-amber-100 text-amber-950 hover:bg-amber-200/80"
                      : "bg-gradient-to-r from-[#F4711C] to-[#FF9436] text-white shadow-xs hover:brightness-105"
                  }`}
                >
                  <Sparkles size={12} aria-hidden="true" />
                  {spotlightActive ? "Hide Code Spotlight" : "Mentor: Show Where & Why"}
                </button>
              </div>
            )}

            {!solved && spotlightActive && jsDiagnosis && (
              <div
                role="region"
                aria-label="ILMU Mentor JavaScript Spotlight"
                className="space-y-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-[#FFF9EC] to-orange-50/70 p-3.5 text-xs text-navy shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-tangerine-deep">
                    <Compass size={13} aria-hidden="true" />
                    ILMU Mentor · Where to Change &amp; Why
                  </span>
                  <button
                    type="button"
                    onClick={onDismissSpotlight}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-extrabold text-navy/60 hover:bg-white hover:text-navy"
                  >
                    <X size={11} aria-hidden="true" />
                    Hide
                  </button>
                </div>
                {jsDiagnosis.targets.map((target) => (
                  <div key={target.blockId} className="space-y-1 rounded-xl bg-white/90 px-3 py-2 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-extrabold text-navy">
                        <span className="mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-amber-900">
                          Where
                        </span>
                        {target.whereJs}
                      </span>
                      <code
                        className={`rounded-lg px-2 py-0.5 font-mono text-[11px] font-black ${
                          target.isFixed ? "bg-emerald-100 text-emerald-800" : "bg-navy/5 text-navy"
                        }`}
                      >
                        {target.jsLine}
                      </code>
                    </div>
                    <p className="font-semibold text-navy/80">
                      <span className="mr-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-black uppercase text-primary">
                        Why
                      </span>
                      {target.why}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <textarea
              id="ipg-code-editor"
              aria-label="JavaScript game code"
              spellCheck={false}
              maxLength={8000}
              readOnly={solved}
              value={code}
              onChange={(event) => update(event.target.value)}
              className="min-h-56 w-full rounded-2xl border-2 border-navy/10 bg-[#121633] p-4 font-mono text-sm leading-6 text-[#E2E8F0] focus:border-primary focus:outline-none"
            />
            {!solved && peekPartner && currentBlocks && (
              <MissionBlocksPreview
                mission={bug.mission}
                values={currentBlocks}
                highlightBlockIds={spotlightActive ? spotlightBlockIds : []}
              />
            )}
          </>
        )}

        {/* Action Row — always visible above the fold */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="btn-adventure px-6 py-3 text-sm font-extrabold"
              disabled={waiting || solved || !code.trim() || !state.connected}
              onClick={submit}
              title={!state.connected ? "Console is not responding — reconnect to run code" : undefined}
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              {waiting
                ? state.connected ? "Beaming Fix to Console…" : "Waiting for Console…"
                : state.connected ? "Beam Fix to Console" : "Console not connected"}
            </button>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-navy/15 bg-navy/[0.03] px-3.5 py-2.5 text-xs font-extrabold text-navy/70 hover:bg-navy/10 disabled:opacity-40"
              disabled={waiting || solved}
              onClick={() => {
                update(bug.starter);
                setBlockVersion((n) => n + 1);
                setError("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset
            </button>
          </div>

          {!solved && (mode === "blocks" || currentBlocks) && (
            <button
              type="button"
              onClick={() => setPeekPartner((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-lavender-light px-3 py-1.5 text-[11px] font-extrabold text-primary hover:bg-primary/15"
            >
              <Eye size={12} aria-hidden="true" />
              {mode === "blocks"
                ? peekPartner ? "Hide JS" : "Peek JS"
                : peekPartner ? "Hide Blocks" : "Peek Blocks"}
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        {!state.connected && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
            Your console stopped answering. Reopen ILMUplay Go to beam your code.
          </p>
        )}

        {!sending && !state.pending && state.result && (
          <div
            className={`rounded-2xl border-2 px-4 py-3 text-sm ${
              solved
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
            role="status"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="flex items-center gap-1.5 font-display text-sm font-black">
                {solved ? (
                  <>
                    <Trophy size={16} className="text-emerald-600" aria-hidden="true" />
                    Bug fixed — game updated live on your console!
                  </>
                ) : (
                  <>
                    <Sparkles size={16} className="text-amber-600" aria-hidden="true" />
                    Not quite yet — try another tweak!
                  </>
                )}
              </strong>
              {solved && unlockedCard && (
                <button
                  type="button"
                  onClick={() => setShowCardModal(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-extrabold text-white shadow-xs transition-transform hover:scale-105"
                >
                  <Sparkles size={11} aria-hidden="true" />
                  View Power Card
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs font-medium opacity-85">
              {state.result.feedback}
              {state.result.totalTests > 0 && ` (${state.result.passedTests}/${state.result.totalTests} tests passed)`}
            </p>
          </div>
        )}
      </div>
    </section>

    {/* Celebratory Concept Power Card Pop-Up Modal */}
    <AnimatePresence>
      {showCardModal && solved && unlockedCard && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setShowCardModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="New Concept Power Card Unlocked"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E24]/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.84, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm space-y-4 rounded-[2rem] border border-white/15 bg-[#161B3E] p-5 text-white shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
          >
            {/* Header + Close button */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC93C]/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#FFE58F]">
                <Sparkles size={13} aria-hidden="true" />
                Power Card Unlocked!
              </span>
              <button
                type="button"
                onClick={() => setShowCardModal(false)}
                aria-label="Close popup"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/75 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Collectible Portrait Trading Card */}
            <ConceptPowerCard card={unlockedCard} unlocked />

            {/* Action buttons */}
            <div className="flex items-center justify-between gap-2.5 pt-1">
              <Link
                href="/my-stuff"
                onClick={() => setShowCardModal(false)}
                className="inline-flex items-center gap-1 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white/90 transition-colors hover:bg-white/20"
              >
                My Card Deck →
              </Link>
              <button
                type="button"
                onClick={() => setShowCardModal(false)}
                className="btn-adventure flex-1 px-5 py-2.5 text-xs font-extrabold"
              >
                Awesome!
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
