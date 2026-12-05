"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bug, Check, Send } from "lucide-react";
import MissionBlocks, { blockValues } from "./mission-blocks";
import { MentorLesson } from "./mentor-lesson";
import { MentorChatPanel } from "./mentor-chat-panel";
import { exchange, draftKey, type Pair, type SessionState, type BugBrief } from "./session";
import { getMission } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { useLearning } from "@/lib/learning-analytics";

// ---------------------------------------------------------------------------
// MissionWorkbench — the bug-fixing view.
//
//   ┌ mission header (what happened / what should happen)
//   ├ ILMU Mentor lesson stage (first visit only, skippable)
//   └ editor (blocks/text + Run Code) + ILMU Mentor chat panel
//
// The connection protocol is unchanged: Run Code goes through the paired
// relay; the phone validates behaviour and applies fixes.
// ---------------------------------------------------------------------------

const lessonDoneKey = (bugId: string) => `ilmuplay-studio-session:lesson:${bugId}`;

export function MissionWorkbench({ pair, state, bug }: { pair: Pair; state: SessionState; bug: BugBrief }) {
  const learning = useLearning();
  // The lesson stage shows once per bug; a completed/skipped lesson is
  // remembered per bug id so refreshes return straight to the workbench.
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
      // sessionStorage can throw in private mode; the lesson just re-shows
    }
    setLessonStage(false);
  }, [bug.id]);

  // The editor state lives here so the mentor chat panel can reference the
  // current code and attempt count without prop-drilling through DebugStage.
  const [code, setCode] = useState(() => sessionStorage.getItem(draftKey(bug.id)) ?? bug.starter);
  const [attempts, setAttempts] = useState(0);
  // latest Run Code outcome, relayed to the mentor's adaptive-hint context
  const [attemptEvent, setAttemptEvent] = useState<"failed" | "solved" | null>(null);
  const updateCode = useCallback((source: string) => {
    setCode(source);
    sessionStorage.setItem(draftKey(bug.id), source);
  }, [bug.id]);

  const missionBrief = (
    <section className="card p-5 sm:p-7">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Bug size={16} /> Wau Adventure · Mission {bug.mission.slice(1)}</p>
      <h2 className="mt-2 text-2xl">{bug.title}</h2>
      <p className="mt-1 text-navy/70">{bug.objective}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <p className="rounded-xl bg-amber-50 p-3 text-sm"><strong className="block">What happened</strong>{bug.observed}</p>
        <p className="rounded-xl bg-emerald-50 p-3 text-sm"><strong className="block">What should happen</strong>{bug.expected}</p>
      </div>
    </section>
  );

  if (lessonStage) {
    return (
      <>
        {missionBrief}
        <MentorLesson bug={bug} ageGroup="9-11" onStartDebugging={startDebugging} />
      </>
    );
  }

  return (
    <>
      {missionBrief}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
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
    </>
  );
}

// ---------------------------------------------------------------------------
// Debug stage — the original bug-fixing editor, always available.
// The mentor chat (hint + questions) lives in the MentorChatPanel beside it.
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
  /** Called with the validation outcome when a Run Code result lands. */
  onAttempt: (passed: boolean) => void;
}) {
  const currentBlocks = blockValues(bug.mission, bug.starter, code);
  const [mode, setMode] = useState(currentBlocks ? "blocks" : "text");
  const [blockVersion, setBlockVersion] = useState(0);
  const [sending, setSending] = useState(false);
  const [previousResultId, setPreviousResultId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const update = updateCode;

  useEffect(() => {
    if (state.pending || (state.result && state.result.draftId !== previousResultId)) {
      setSending(false);
    }
  }, [state, previousResultId]);

  // Relay each Run Code validation outcome to the workbench (attempt counter
  // + the mentor's adaptive-hint session context).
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
    recordCompletion(mission.id, {
      missionId: mission.id,
      passed: true,
      message: result.feedback,
      testsPassed: result.passedTests,
      totalTests: result.totalTests,
      nextMissionUnlocked: true,
    });
    // `learning` and `recordCompletion` are intentionally omitted: they are
    // context values whose identity changes on every snapshot write, which
    // would re-trigger this effect and loop. The ref guard above makes the
    // effect once-per-draft regardless.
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

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-xl">{solved ? "Your fix" : "Fix the code"}</h2>
        {solved && (
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <Check size={12} /> fixed
          </span>
        )}
        <button className="btn-ghost px-3 py-2" aria-pressed={mode === "blocks"} disabled={solved} onClick={() => {
          if (!currentBlocks) setError("This draft contains code outside the guided blocks. Keep editing in Text, or reset to start over in Blocks.");
          else { setError(""); setMode("blocks"); }
        }}>Blocks</button>
        <button className="btn-ghost px-3 py-2" aria-pressed={mode === "text"} onClick={() => { setError(""); setMode("text"); }}>Text</button>
      </div>
      {mode === "blocks" && currentBlocks && !solved ? (
        <MissionBlocks key={blockVersion} mission={bug.mission} starter={bug.starter} values={currentBlocks} onChange={update} />
      ) : (
        <textarea id="ipg-code-editor" aria-label="Game code" spellCheck={false} maxLength={8000} readOnly={solved} value={code}
          onChange={(event) => update(event.target.value)}
          className="min-h-52 w-full rounded-xl bg-slate-950 p-4 font-mono text-sm leading-6 text-white" />
      )}
      <div className="flex flex-wrap gap-3">
        <button
          className="btn-primary px-4 py-2"
          disabled={waiting || solved || !code.trim() || !state.connected}
          onClick={submit}
          title={!state.connected ? "Go is not responding — reconnect your phone to run code" : undefined}
        >
          <Send size={16} />
          {waiting
            ? state.connected ? "Running on Go…" : "Waiting for Go to reconnect…"
            : state.connected ? "Run Code" : "Go not connected"}
        </button>
        <button className="btn-ghost px-3 py-2" disabled={waiting || solved} onClick={() => { update(bug.starter); setBlockVersion((n) => n + 1); setError(""); }}>Reset code</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!state.connected && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">
          Your phone stopped answering. Code you send will only run once ILMUplay Go reconnects.
        </p>
      )}
      {!sending && !state.pending && state.result && (
        <div className={`rounded-xl p-4 text-sm ${solved ? "bg-emerald-50" : "bg-amber-50"}`} role="status">
          <strong className="block">
            {solved
              ? "Bug fixed — the game is updated on Go! Keep flying!"
              : "The game is still paused. Try another edit."}
          </strong>
          {state.result.feedback}
          {state.result.totalTests > 0 && <p>{state.result.passedTests}/{state.result.totalTests} game tests passed on Go.</p>}
        </div>
      )}

      <p className="text-center text-[10px] font-semibold text-navy/40">
        Stuck? Ask ILMU Mentor on the right — a hint never blocks your code.
      </p>
    </section>
  );
}

