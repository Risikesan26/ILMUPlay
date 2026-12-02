"use client";

import { useCallback, useEffect, useState } from "react";
import { Bug, Gamepad2, Lightbulb, Link2, Radio, Send } from "lucide-react";
import MissionBlocks, { blockValues } from "./mission-blocks";

type Pair = { token: string; code: string };
type BugBrief = {
  id: string; mission: string; title: string; concept: string;
  objective: string; observed: string; expected: string; starter: string;
};
type State = {
  connected: boolean;
  bug: BugBrief | null;
  pending: boolean;
  result: { draftId: string; passed: boolean; passedTests: number; totalTests: number; feedback: string } | null;
};
const storageKey = "ilmuplay-studio-session";
const draftKey = (id: string) => `${storageKey}:draft:${id}`;

class PairingError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function exchange<T>(data: object): Promise<T> {
  const response = await fetch("/api/go-session", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), signal: AbortSignal.timeout(10_000),
  });
  const payload = await response.json();
  if (!response.ok) throw new PairingError(payload.error, response.status);
  return payload;
}

export default function ConnectPage() {
  const [pair, setPair] = useState<Pair | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem(storageKey);
    if (stored) {
      try { setPair(JSON.parse(stored)); } catch { sessionStorage.removeItem(storageKey); }
    }
  }, []);

  useEffect(() => {
    if (!pair) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await exchange<State>({ action: "state", token: pair.token });
        if (active) { setState(next); setError(""); }
      } catch (err) {
        if (active) {
          setError(err instanceof PairingError ? err.message : "Studio lost the connection. Retrying…");
          if (err instanceof PairingError && err.status === 401) {
            sessionStorage.removeItem(storageKey);
            setPair(null);
            setState(null);
            return;
          }
        }
      }
      if (active) timer = setTimeout(poll, 900);
    };
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [pair]);

  async function start() {
    setBusy(true);
    setError("");
    try {
      const next = await exchange<Pair>({ action: "create" });
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      setPair(next);
    } catch {
      setError("Couldn’t make a connection code. Try again.");
    } finally { setBusy(false); }
  }

  async function disconnect() {
    if (!pair) return;
    setBusy(true);
    try {
      await exchange({ action: "disconnect", token: pair.token });
      sessionStorage.removeItem(storageKey);
      if (state?.bug) sessionStorage.removeItem(draftKey(state.bug.id));
      setPair(null);
      setState(null);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t disconnect.");
    } finally { setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-5">
      <header className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Radio size={16} /> Go + Studio</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">Connected Studio</h1>
          <p className="mt-1 text-sm text-navy/65">Play on Go. Fix your game here.</p>
        </div>
        {pair && <button className="btn-ghost px-4 py-2 text-sm" disabled={busy} onClick={disconnect}>End session</button>}
      </header>
      {error && <p role="alert" className="card border-amber-300 p-4 text-sm">{error}</p>}
      {!pair && (
        <section className="card p-7">
          <h2 className="text-xl">Pair your console</h2>
          <p className="my-3 text-sm text-navy/70">Open ILMUplay Go on your phone. Choose Connect Studio and enter the code shown here.</p>
          <button className="btn-primary px-5 py-3" disabled={busy} onClick={start}><Link2 size={18} /> Create connection code</button>
        </section>
      )}
      {pair && (!state?.connected ? (
        <section className="card p-7">
          <h2 className="text-xl">Enter this code on Go</h2>
          <output className="my-4 inline-block rounded-2xl bg-primary/10 px-5 py-3 font-mono text-3xl font-bold tracking-[.16em] text-primary">{pair.code}</output>
          <p className="text-sm text-navy/70">The code expires in 10 minutes and can pair one console.</p>
        </section>
      ) : !state.bug ? (
        <section className="card p-7" role="status">
          <Gamepad2 className="mb-3 text-primary" />
          <h2 className="text-xl">Go is connected</h2>
          <p className="mt-2 text-sm text-navy/70">Start Wau Adventure on Go. When you find a bug, its mission will open here.</p>
        </section>
      ) : (
        <MissionWorkbench key={state.bug.id} pair={pair} state={state} bug={state.bug} />
      ))}
    </main>
  );
}

function MissionWorkbench({ pair, state, bug }: { pair: Pair; state: State; bug: BugBrief }) {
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

  async function submit() {
    setPreviousResultId(state.result?.draftId);
    setSending(true);
    setError("");
    try {
      await exchange({ action: "submit", token: pair.token, bugId: bug.id, source: code });
      setAttempts((n) => n + 1);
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
      if (action === "requestHint") setHintCount((n) => n + 1);
      else setQuestion("");
    } catch {
      setMentorError("Mentor is unavailable. You can still test your fix on Go.");
    } finally { setThinking(false); }
  }

  const waiting = sending || state.pending;
  const solved = state.result?.passed;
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
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="card space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto text-xl">Fix the code</h2>
            <button className="btn-ghost px-3 py-2" aria-pressed={mode === "blocks"} disabled={solved} onClick={() => {
              if (!currentBlocks) setError("This draft contains code outside the guided blocks. Keep editing in Text, or reset to start over in Blocks.");
              else { setError(""); setMode("blocks"); }
            }}>Blocks</button>
            <button className="btn-ghost px-3 py-2" aria-pressed={mode === "text"} onClick={() => { setError(""); setMode("text"); }}>Text</button>
          </div>
          {mode === "blocks" && currentBlocks && !solved ? (
            <MissionBlocks key={blockVersion} mission={bug.mission} starter={bug.starter} values={currentBlocks} onChange={update} />
          ) : (
            <textarea aria-label="Game code" spellCheck={false} maxLength={8000} readOnly={solved} value={code}
              onChange={(event) => update(event.target.value)}
              className="min-h-52 w-full rounded-xl bg-slate-950 p-4 font-mono text-sm leading-6 text-white" />
          )}
          <div className="flex flex-wrap gap-3">
            <button className="btn-primary px-4 py-2" disabled={waiting || solved || !code.trim()} onClick={submit}>
              <Send size={16} /> {waiting ? "Go is checking…" : "Test on Go"}
            </button>
            <button className="btn-ghost px-3 py-2" disabled={waiting || solved} onClick={() => { update(bug.starter); setBlockVersion((n) => n + 1); setError(""); }}>Reset code</button>
          </div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {!sending && !state.pending && state.result && (
            <div className={`rounded-xl p-4 text-sm ${solved ? "bg-emerald-50" : "bg-amber-50"}`} role="status">
              <strong className="block">{solved ? "Bug fixed. Continue playing on Go!" : "The game is still paused. Try another edit."}</strong>
              {state.result.feedback}
              {state.result.totalTests > 0 && <p>{state.result.passedTests}/{state.result.totalTests} game tests passed.</p>}
            </div>
          )}
        </section>
        <aside className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-xl"><Lightbulb size={20} className="text-primary" /> ILMU Mentor</h2>
          <p className="text-sm text-navy/70">Get a clue based on this mission and your current code.</p>
          <label className="block text-sm">Age group
            <select className="ml-2 rounded-lg border p-1" value={age} onChange={(event) => setAge(event.target.value)}>
              <option>9-11</option><option>12-15</option>
            </select>
          </label>
          <button className="btn-ghost px-3 py-2" disabled={thinking} onClick={() => ask("requestHint")}>{thinking ? "Thinking…" : "Get a hint"}</button>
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
        </aside>
      </div>
    </>
  );
}
