"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bug, Check, Lightbulb, Send } from "lucide-react";
import MissionBlocks, { blockValues } from "./mission-blocks";
import { exchange, draftKey, type Pair, type SessionState, type BugBrief } from "./session";
import { getMission } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import { useLearning } from "@/lib/learning-analytics";

// ---------------------------------------------------------------------------
// MissionWorkbench — the bug-fixing view.
//
//   ┌ mission header (what happened / what should happen)
//   └ editor (blocks/text + Run Code)
//
// The connection protocol is unchanged: Run Code goes through the paired
// relay; the phone validates behaviour and applies fixes.
// ---------------------------------------------------------------------------

export function MissionWorkbench({ pair, state, bug }: { pair: Pair; state: SessionState; bug: BugBrief }) {
  const learning = useLearning();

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

  return (
    <>
      <section className="card p-5 sm:p-7">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Bug size={16} /> Wau Adventure · Mission {bug.mission.slice(1)}</p>
        <h2 className="mt-2 text-2xl">{bug.title}</h2>
        <p className="mt-1 text-navy/70">{bug.objective}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <p className="rounded-xl bg-amber-50 p-3 text-sm"><strong className="block">What happened</strong>{bug.observed}</p>
          <p className="rounded-xl bg-emerald-50 p-3 text-sm"><strong className="block">What should happen</strong>{bug.expected}</p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <DebugStage
          pair={pair}
          state={state}
          bug={bug}
          learning={learning}
          reportLearning={reportLearning}
        />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Debug stage — the original bug-fixing editor, always available.
// ---------------------------------------------------------------------------

function DebugStage({
  pair, state, bug, learning, reportLearning,
}: {
  pair: Pair;
  state: SessionState;
  bug: BugBrief;
  learning: ReturnType<typeof useLearning>;
  reportLearning: (event: { type: string; mission: string; correct?: boolean; detail?: string }) => void;
}) {
  const [code, setCode] = useState(() => sessionStorage.getItem(draftKey(bug.id)) ?? bug.starter);
  const currentBlocks = blockValues(bug.mission, bug.starter, code);
  const [mode, setMode] = useState(currentBlocks ? "blocks" : "text");
  const [blockVersion, setBlockVersion] = useState(0);
  const [sending, setSending] = useState(false);
  const [previousResultId, setPreviousResultId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [mentor, setMentor] = useState<{ message: string; generatedBy?: string } | null>(null);
  const [hintCount, setHintCount] = useState(0);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [mentorError, setMentorError] = useState("");
  const [age, setAge] = useState("9-11");
  const update = useCallback((source: string) => {
    setCode(source);
    sessionStorage.setItem(draftKey(bug.id), source);
  }, [bug.id]);

  useEffect(() => {
    if (state.pending || (state.result && state.result.draftId !== previousResultId)) {
      setSending(false);
    }
  }, [state, previousResultId]);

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
      setAttempts((n) => n + 1);
      learning.recordDebugAttempt(bug.mission);
      reportLearning({ type: "debugAttempt", mission: bug.mission, correct: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send the edit.");
      setSending(false);
    }
  }

  async function ask(action: "requestHint" | "sendMessage") {
    setThinking(true);
    setMentorError("");
    try {
      const concept = ["variables", "operators", "conditions", "loops", "functions"][Number(bug.mission[1]) - 1];
      const response = await fetch(`/api/go-mentor/${action}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: "go-player", gameId: "wau-adventure", missionId: `mission-0${bug.mission[1]}`,
          programmingConcept: concept, currentCode: code, attemptCount: Math.min(999, attempts),
          hintsRequested: Math.min(2, hintCount), ageGroup: age,
          missionTitle: bug.title, objective: bug.objective, expected: bug.expected, observed: bug.observed,
          studentQuestion: action === "sendMessage" ? question.trim() : undefined,
        }),
      });
      if (!response.ok) throw new Error();
      setMentor(await response.json());
      if (action === "requestHint") {
        setHintCount((n) => n + 1);
        learning.recordHintUsed(bug.mission);
        reportLearning({ type: "hintUsed", mission: bug.mission });
      } else setQuestion("");
    } catch {
      setMentorError("Mentor is unavailable. You can still test your fix on Go.");
    } finally { setThinking(false); }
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

      {/* Optional hints — the mentor stays available but never required. */}
      <details className="rounded-xl bg-navy/3 p-3">
        <summary className="cursor-pointer text-sm font-bold text-navy/70">
          <Lightbulb size={14} className="mr-1 inline text-primary" /> Need a hint? Ask ILMU Mentor
        </summary>
        <div className="mt-3 space-y-2">
          <label className="block text-sm">Age group
            <select className="ml-2 rounded-lg border p-1" value={age} onChange={(event) => setAge(event.target.value)}>
              <option>9-11</option><option>12-15</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost px-3 py-1.5 text-sm" disabled={thinking} onClick={() => ask("requestHint")}>{thinking ? "Thinking…" : "Get a hint"}</button>
          </div>
          <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void ask("sendMessage"); }}>
            <input aria-label="Ask ILMU Mentor" placeholder="Ask a question" maxLength={800}
              className="min-w-0 flex-1 rounded-xl border border-navy/15 px-3 py-2" value={question} onChange={(event) => setQuestion(event.target.value)} />
            <button className="btn-ghost px-3" aria-label="Send question" disabled={thinking || !question.trim()}><Send size={16} /></button>
          </form>
          {mentorError && <p role="alert" className="text-sm text-red-700">{mentorError}</p>}
          {mentor && <div className="whitespace-pre-line rounded-xl bg-primary/5 p-3 text-sm" role="status">
            {mentor.generatedBy === "retrieval_fallback" && <strong className="mb-1 block">Knowledge base hint</strong>}
            {mentor.message}
          </div>}
        </div>
      </details>
    </section>
  );
}

