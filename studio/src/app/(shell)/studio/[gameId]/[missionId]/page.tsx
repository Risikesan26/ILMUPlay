"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import * as Blockly from "blockly";
import Editor from "@monaco-editor/react";
import {
  Play,
  RotateCcw,
  CheckCircle2,
  Save,
  Blocks,
  FileCode2,
  Lightbulb,
  Send,
  Loader2,
  ArrowLeft,
  Bug,
  Target,
  Sparkles,
  PartyPopper,
  Lock,
  ChevronRight,
  XCircle,
} from "lucide-react";
import { getGame, getMission, conceptLabels } from "@/lib/game-data";
import { useProgress } from "@/lib/progress-store";
import {
  gameEngineService,
  validationService,
  mentorService,
  mockGameEngine,
} from "@/lib/services";
import {
  programToText,
  textToProgram,
  ParseError,
  cloneProgram,
} from "@/lib/ir-compiler";
import {
  registerIlmuBlocks,
  loadProgramIntoWorkspace,
  workspaceToProgram,
  createToolbox,
} from "@/lib/blockly-ir";
import type {
  MissionProgram,
  ValidationResult,
  MentorMessage,
} from "@/lib/types";
import { MentorMascot } from "@/components/artwork";
import {
  DifficultyBadge,
  XpBadge,
  MockBadge,
} from "@/components/ui";

// ---------------------------------------------------------------------------
// ILMUplay Studio — the coding workspace.
// Blocks and text edit the SAME MissionProgram IR; switching converts via
// ir-compiler and preserves the student's work.
// ---------------------------------------------------------------------------

export default function StudioPage() {
  const params = useParams<{ gameId: string; missionId: string }>();
  const { gameId, missionId } = params;
  const game = getGame(gameId);
  const mission = getMission(missionId);
  const {
    student,
    progress,
    setLastMission,
    recordAttempt,
    recordHintUsed,
    completeMission,
  } = useProgress();

  const [editorMode, setEditorMode] = useState<"blocks" | "text">("blocks");
  const [program, setProgram] = useState<MissionProgram | null>(null);
  const [codeText, setCodeText] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [conversionNote, setConversionNote] = useState<string | null>(null);

  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [completionOutcome, setCompletionOutcome] = useState<{
    xpAwarded: number;
    newAchievements: string[];
  } | null>(null);

  const [mentorMessages, setMentorMessages] = useState<MentorMessage[]>([
    {
      id: "intro",
      role: "mentor",
      text: "Hi! I'm ILMU Mentor, your debugging buddy. Ask me anything about this mission, or tap a hint below. I won't give the answer away — but I'll help you find it!",
    },
  ]);
  const [mentorInput, setMentorInput] = useState("");
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorError, setMentorError] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);

  const [runResult, setRunResult] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [activePanel, setActivePanel] = useState<"brief" | "code" | "mentor">(
    "code"
  );

  const blocklyDivRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.Workspace | null>(null);
  const programRef = useRef<MissionProgram | null>(null);
  const suppressWorkspaceEvents = useRef(false);

  const missionProgress = mission ? progress[mission.id] : undefined;
  const hintsUsed = missionProgress?.hintsUsed ?? 0;

  // --- Init ---------------------------------------------------------------
  useEffect(() => {
    if (!mission) return;
    setProgram(cloneProgram(mission.initialIr));
    programRef.current = cloneProgram(mission.initialIr);
    setCodeText(mission.initialCode);
    setValidation(null);
    setCompletionOutcome(null);
    setRunResult(null);
    setParseError(null);
    setConversionNote(null);
    setHintsShown(0);
    setLastMission(mission.id);
    gameEngineService.initialiseGame(gameId, missionId, mission.initialIr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, missionId]);

  // --- Blockly workspace lifecycle ----------------------------------------
  useEffect(() => {
    if (editorMode !== "blocks" || !blocklyDivRef.current || !mission) return;

    registerIlmuBlocks(mission.initialIr.functions.map((f) => f.name));
    const workspace = Blockly.inject(blocklyDivRef.current, {
      toolbox: createToolbox(
        mission.initialIr.functions.map((f) => f.name)
      ),
      grid: { spacing: 28, length: 3, colour: "#E5E7F0", snap: true },
      zoom: { controls: true, minScale: 0.6, maxScale: 1.4 },
      trashcan: true,
      media: "https://unpkg.com/blockly@13.5.0/media/",
    });
    workspaceRef.current = workspace;

    if (programRef.current) {
      suppressWorkspaceEvents.current = true;
      loadProgramIntoWorkspace(workspace, programRef.current);
      suppressWorkspaceEvents.current = false;
    }

    const onChange = (event: Blockly.Events.Abstract) => {
      if (suppressWorkspaceEvents.current) return;
      if (event.isUiEvent) return;
      const p = workspaceToProgram(workspace);
      programRef.current = p;
      setProgram(p);
      setCodeText(programToText(p));
      setSaved(false);
    };
    workspace.addChangeListener(onChange);

    return () => {
      workspace.dispose();
      workspaceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorMode, missionId]);

  // --- Editor switching ----------------------------------------------------
  const switchToText = useCallback(() => {
    // Blocks -> Text: convert current IR (already kept in sync).
    if (programRef.current) {
      setCodeText(programToText(programRef.current));
    }
    setParseError(null);
    setConversionNote(null);
    setEditorMode("text");
  }, []);

  const switchToBlocks = useCallback(() => {
    // Text -> Blocks: parse text into IR; show friendly error if unsupported.
    try {
      const p = textToProgram(codeText);
      programRef.current = p;
      setProgram(p);
      setParseError(null);
      setConversionNote(
        "Your code was converted back to blocks. Everything you changed is kept!"
      );
      setEditorMode("blocks");
    } catch (err) {
      const message =
        err instanceof ParseError
          ? err.message
          : "Something in this code can't be shown as blocks yet.";
      setParseError(message);
    }
  }, [codeText]);

  const handleTextChange = useCallback((value: string | undefined) => {
    setCodeText(value ?? "");
    setSaved(false);
    try {
      const p = textToProgram(value ?? "");
      programRef.current = p;
      setProgram(p);
      setParseError(null);
    } catch {
      // Keep the text; parsing is retried on switch/submit.
    }
  }, []);

  // --- Actions -------------------------------------------------------------
  const handleReset = useCallback(() => {
    if (!mission) return;
    const fresh = cloneProgram(mission.initialIr);
    programRef.current = fresh;
    setProgram(fresh);
    setCodeText(mission.initialCode);
    setValidation(null);
    setRunResult(null);
    setParseError(null);
    setCompletionOutcome(null);
    if (workspaceRef.current) {
      suppressWorkspaceEvents.current = true;
      loadProgramIntoWorkspace(workspaceRef.current, fresh);
      suppressWorkspaceEvents.current = false;
    }
    gameEngineService.updateGameCode(fresh);
  }, [mission]);

  const handleRunGame = useCallback(() => {
    if (!programRef.current) return;
    gameEngineService.updateGameCode(programRef.current);
    gameEngineService.runGame();
    mockGameEngine.collectCoin();
    const state = mockGameEngine.getState();
    setRunResult(
      state.score > 0
        ? `Game ran with your code — the score is now ${state.score}. The fix works!`
        : "Game ran with your code — the score stayed at 0. The bug is still there…"
    );
  }, []);

  const handleCheckSolution = useCallback(async () => {
    if (!mission || !programRef.current) return;
    setValidating(true);
    setValidation(null);
    setCompletionOutcome(null);
    try {
      const result = await validationService.validateSolution({
        missionId: mission.id,
        gameId: mission.gameId,
        studentId: student.id,
        code: programToText(programRef.current),
        program: programRef.current,
      });
      setValidation(result);
      if (result.passed) {
        const outcome = completeMission(mission.id, result);
        setCompletionOutcome({
          xpAwarded: outcome.xpAwarded,
          newAchievements: outcome.newAchievements,
        });
      } else {
        recordAttempt(mission.id);
      }
    } catch {
      setValidation({
        missionId: mission.id,
        passed: false,
        message: "The validation service could not be reached. Please try again.",
        testsPassed: 0,
        totalTests: 0,
        nextMissionUnlocked: false,
      });
    } finally {
      setValidating(false);
    }
  }, [mission, student.id, completeMission, recordAttempt]);

  const handleSave = useCallback(() => {
    // Progress persists automatically via the store; this button confirms
    // the current code is kept as the mission's working state.
    setSaved(true);
    if (program) {
      gameEngineService.updateGameCode(program);
    }
  }, [program]);

  // --- Mentor ---------------------------------------------------------------
  const sendMentorQuestion = useCallback(
    async (question: string) => {
      if (!mission || !question.trim()) return;
      setMentorMessages((msgs) => [
        ...msgs,
        { id: `s-${Date.now()}`, role: "student", text: question.trim() },
      ]);
      setMentorInput("");
      setMentorLoading(true);
      setMentorError(null);
      try {
        const response = await mentorService.sendMessage({
          studentId: student.id,
          gameId: mission.gameId,
          missionId: mission.id,
          programmingConcept: mission.programmingConcept,
          currentCode: codeText,
          attemptCount: missionProgress?.attempts ?? 0,
          hintsRequested: hintsUsed,
          studentQuestion: question,
        });
        setMentorMessages((msgs) => [
          ...msgs,
          {
            id: `m-${Date.now()}`,
            role: "mentor",
            text: response.message,
            hintLevel: response.hintLevel,
          },
        ]);
      } catch {
        setMentorError(
          "ILMU Mentor is having trouble answering. Please try again."
        );
      } finally {
        setMentorLoading(false);
      }
    },
    [mission, student.id, codeText, missionProgress?.attempts, hintsUsed]
  );

  const requestHint = useCallback(async () => {
    if (!mission) return;
    setMentorLoading(true);
    setMentorError(null);
    try {
      const response = await mentorService.requestHint({
        studentId: student.id,
        gameId: mission.gameId,
        missionId: mission.id,
        programmingConcept: mission.programmingConcept,
        currentCode: codeText,
        attemptCount: missionProgress?.attempts ?? 0,
        hintsRequested: hintsUsed,
      });
      recordHintUsed(mission.id);
      setHintsShown((n) => n + 1);
      setMentorMessages((msgs) => [
        ...msgs,
        {
          id: `h-${Date.now()}`,
          role: "mentor",
          text: response.message,
          hintLevel: response.hintLevel,
        },
      ]);
    } catch {
      setMentorError("Could not fetch a hint right now. Try again?");
    } finally {
      setMentorLoading(false);
    }
  }, [
    mission,
    student.id,
    codeText,
    missionProgress?.attempts,
    hintsUsed,
    recordHintUsed,
  ]);

  if (!game || !mission) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl">Mission not found</h1>
        <Link href="/games" className="btn-primary mt-4 px-5 py-2 text-sm">
          Back to Games
        </Link>
      </div>
    );
  }

  const nextMissionId =
    getMission(`mission-${String(mission.order + 1).padStart(2, "0")}`)?.id ??
    null;
  const missionCompleted = missionProgress?.status === "completed";

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/games/${game.id}`}
          className="btn-ghost px-3 py-2 text-sm"
          aria-label="Back to mission map"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Exit Studio
        </Link>
        <div className="flex-1 min-w-0">
          <p className="truncate text-xs font-bold uppercase tracking-widest text-navy/40">
            ILMUplay Studio · Mission {String(mission.order).padStart(2, "0")}
          </p>
          <h1 className="truncate text-xl sm:text-2xl">{mission.title}</h1>
        </div>
        <DifficultyBadge difficulty={mission.difficulty} />
        <XpBadge xp={mission.xpReward} />
      </div>

      {/* Mobile panel switcher */}
      <div className="flex gap-2 lg:hidden" role="tablist" aria-label="Studio panels">
        {(["brief", "code", "mentor"] as const).map((panel) => (
          <button
            key={panel}
            role="tab"
            aria-selected={panel === activePanel}
            onClick={() => setActivePanel(panel)}
            className={`flex-1 rounded-2xl px-3 py-2 text-xs font-bold capitalize ${
              panel === activePanel
                ? "bg-primary text-white"
                : "bg-white text-navy/60"
            }`}
          >
            {panel === "brief" ? "Mission" : panel === "code" ? "Code" : "Mentor"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[290px_1fr_320px]">
        {/* LEFT — Mission brief */}
        <aside className={activePanel === "brief" ? "" : "hidden lg:block"}>
          <div className="card space-y-4 p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">
                Mission {String(mission.order).padStart(2, "0")}
              </span>
              <span className="rounded-full bg-lavender-light px-3 py-1 text-xs font-bold text-primary">
                {conceptLabels[mission.programmingConcept]}
              </span>
            </div>
            <div>
              <h2 className="text-lg">{mission.title}</h2>
              <p className="mt-1 text-sm text-navy/70">{mission.description}</p>
            </div>

            <div className="rounded-2xl bg-error-light p-4">
              <h3 className="flex items-center gap-2 text-sm">
                <Bug size={16} className="text-error" aria-hidden="true" />
                The Bug
              </h3>
              <p className="mt-1 text-sm text-navy/70">{mission.bugDescription}</p>
            </div>
            <div className="rounded-2xl bg-success-light p-4">
              <h3 className="flex items-center gap-2 text-sm">
                <Target size={16} className="text-success" aria-hidden="true" />
                Expected behaviour
              </h3>
              <p className="mt-1 text-sm text-navy/70">{mission.expectedBehaviour}</p>
            </div>

            {/* Hints */}
            <div>
              <h3 className="flex items-center gap-2 text-sm">
                <Lightbulb size={16} className="text-orange" aria-hidden="true" />
                Hints
              </h3>
              <div className="mt-2 space-y-2">
                {mission.hints.slice(0, hintsShown).map((h, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-orange-light p-3 text-xs leading-relaxed text-navy/70"
                  >
                    <span className="font-bold text-[#C77A1D]">
                      Hint {i + 1}:
                    </span>{" "}
                    {h.text}
                  </div>
                ))}
                {hintsShown < mission.hints.length && (
                  <button
                    onClick={requestHint}
                    disabled={mentorLoading}
                    className="btn-secondary w-full px-4 py-2 text-xs"
                  >
                    {mentorLoading ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Lightbulb size={14} aria-hidden="true" />
                    )}
                    Ask for a hint ({mission.hints.length - hintsShown} left)
                  </button>
                )}
                <p className="text-center text-[10px] font-semibold text-navy/40">
                  Using hints may affect the Independent Thinker badge.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-navy/5 px-4 py-3 text-xs font-bold text-navy/60">
              <span>Status</span>
              <span className={missionCompleted ? "text-success" : "text-primary"}>
                {missionCompleted ? "Completed" : "In progress"}
              </span>
            </div>
          </div>
        </aside>

        {/* CENTRE — Code editor */}
        <section className={activePanel === "code" ? "" : "hidden lg:block"}>
          <div className="card flex h-[560px] flex-col overflow-hidden">
            {/* Editor header */}
            <div className="flex flex-wrap items-center gap-2 border-b border-navy/5 p-3">
              <div
                role="tablist"
                aria-label="Editor mode"
                className="flex rounded-2xl bg-navy/5 p-1"
              >
                <button
                  role="tab"
                  aria-selected={editorMode === "blocks"}
                  onClick={() => (editorMode === "text" ? switchToBlocks() : undefined)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    editorMode === "blocks"
                      ? "bg-white text-primary shadow-soft"
                      : "text-navy/50"
                  }`}
                >
                  <Blocks size={14} aria-hidden="true" /> Blocks
                </button>
                <button
                  role="tab"
                  aria-selected={editorMode === "text"}
                  onClick={() =>
                    editorMode === "blocks" ? switchToText() : undefined
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    editorMode === "text"
                      ? "bg-white text-primary shadow-soft"
                      : "text-navy/50"
                  }`}
                >
                  <FileCode2 size={14} aria-hidden="true" /> Text
                </button>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <MockBadge visible={process.env.NODE_ENV !== "production"} />
                <button
                  onClick={handleReset}
                  className="btn-ghost px-3 py-1.5 text-xs"
                  title="Reset code to the original buggy version"
                >
                  <RotateCcw size={13} aria-hidden="true" /> Reset
                </button>
              </div>
            </div>

            {/* Conversion / parse notes */}
            {conversionNote && (
              <p
                role="status"
                className="bg-success-light px-4 py-2 text-xs font-semibold text-success"
              >
                {conversionNote}
              </p>
            )}
            {parseError && editorMode === "text" && (
              <p role="alert" className="bg-error-light px-4 py-2 text-xs font-semibold text-error">
                {parseError} — fix the highlighted part, or stay in Text mode to keep working.
              </p>
            )}

            {/* Editor body */}
            <div className="relative flex-1">
              {editorMode === "blocks" ? (
                <div ref={blocklyDivRef} className="blockly-editor-container" data-testid="blockly-editor" />
              ) : (
                <Editor
                  height="100%"
                  defaultLanguage="javascript"
                  value={codeText}
                  onChange={handleTextChange}
                  // Expose the editor instance for integrations and testing.
                  onMount={(editor) => {
                    (
                      window as unknown as { __ilmuMonaco?: unknown }
                    ).__ilmuMonaco = editor;
                  }}
                  theme="vs"
                  options={{
                    fontSize: 15,
                    fontFamily: "var(--font-inter), monospace",
                    minimap: { enabled: false },
                    lineNumbers: "on",
                    roundedSelection: true,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 4,
                    renderWhitespace: "none",
                    padding: { top: 14 },
                    // Beginner-friendly: keep typing predictable.
                    autoClosingBrackets: "never",
                    autoClosingQuotes: "never",
                    autoIndent: "keep",
                    cursorBlinking: "smooth",
                    wordWrap: "on",
                  }}
                  loading={
                    <div className="flex h-full items-center justify-center gap-2 text-sm text-navy/50">
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Loading editor…
                    </div>
                  }
                />
              )}
            </div>

            {/* Run result strip */}
            {runResult && (
              <p
                role="status"
                data-testid="run-result"
                className="border-t border-navy/5 bg-lavender-light px-4 py-2.5 text-xs font-semibold text-navy/70"
              >
                {runResult}
              </p>
            )}

            {/* BOTTOM ACTION BAR */}
            <div className="flex flex-wrap items-center gap-2 border-t border-navy/5 bg-white p-3">
              <button onClick={handleRunGame} className="btn-primary px-4 py-2 text-sm">
                <Play size={15} fill="currentColor" aria-hidden="true" /> Run Game
              </button>
              <button onClick={handleReset} className="btn-secondary px-4 py-2 text-sm">
                <RotateCcw size={15} aria-hidden="true" /> Reset Code
              </button>
              <button
                onClick={handleCheckSolution}
                disabled={validating}
                className="btn-success px-4 py-2 text-sm"
              >
                {validating ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={15} aria-hidden="true" />
                )}
                Check Solution
              </button>
              <button
                onClick={handleSave}
                className="btn-secondary ml-auto px-4 py-2 text-sm"
              >
                <Save size={15} aria-hidden="true" /> Save Progress
              </button>
              {saved && (
                <span className="text-xs font-bold text-success" role="status">
                  Saved!
                </span>
              )}
            </div>
          </div>

          {/* Validation feedback */}
          {validation && (
            <div
              role="alert"
              data-testid="validation-result"
              className={`animate-pop-in card mt-4 border-2 p-5 ${
                validation.passed
                  ? "border-success/50 bg-success-light"
                  : "border-error/40 bg-error-light"
              }`}
            >
              {validation.passed ? (
                <div className="flex items-start gap-3">
                  <PartyPopper size={26} className="text-success" aria-hidden="true" />
                  <div className="flex-1">
                    <h3 className="text-lg text-navy">Mission complete!</h3>
                    <p className="mt-1 text-sm text-navy/70">{validation.message}</p>
                    <p className="mt-2 text-xs font-bold text-navy/60">
                      Tests passed: {validation.testsPassed}/{validation.totalTests}
                    </p>
                    {completionOutcome && (
                      <p className="mt-1 text-xs font-bold text-[#C77A1D]">
                        {completionOutcome.xpAwarded > 0
                          ? `+${completionOutcome.xpAwarded} XP awarded!`
                          : "Already completed — no duplicate XP (nice replay, though!)"}
                      </p>
                    )}
                    {completionOutcome?.newAchievements.map((name) => (
                      <p key={name} className="mt-1 text-xs font-bold text-primary">
                        Badge unlocked: {name}
                      </p>
                    ))}
                    {nextMissionId && (
                      <Link
                        href={`/play/${game.id}/${nextMissionId}`}
                        className="btn-primary mt-3 px-5 py-2 text-sm"
                      >
                        Continue to Mission {mission.order + 1}
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <XCircle size={26} className="text-error" aria-hidden="true" />
                  <div className="flex-1">
                    <h3 className="text-lg text-navy">Not quite yet!</h3>
                    <p className="mt-1 text-sm text-navy/70">
                      {validation.message} Your code is safe — keep trying.
                    </p>
                    {validation.failures && validation.failures.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs font-semibold text-navy/60">
                        {validation.failures.map((f) => (
                          <li key={f} className="flex items-center gap-1.5">
                            <Lock size={11} aria-hidden="true" /> {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-xs font-bold text-primary">
                      Tip: ask ILMU Mentor for a hint on the right!
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* RIGHT — ILMU Mentor */}
        <aside className={activePanel === "mentor" ? "" : "hidden lg:block"}>
          <div className="card flex h-[560px] flex-col overflow-hidden lg:h-auto lg:max-h-[720px]">
            <div className="flex items-center gap-3 border-b border-navy/5 p-4">
              <MentorMascot size={44} />
              <div>
                <h2 className="text-base">ILMU Mentor</h2>
                <p className="text-[11px] font-semibold text-navy/50">
                  Your friendly debugging tutor
                </p>
              </div>
              <MockBadge visible={process.env.NODE_ENV !== "production"} className="ml-auto" />
            </div>

            <div
              className="flex-1 space-y-3 overflow-y-auto p-4"
              data-testid="mentor-messages"
            >
              {mentorMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === "student"
                      ? "ml-auto bg-primary text-white"
                      : "bg-lavender-light text-navy"
                  }`}
                >
                  {msg.hintLevel !== undefined && (
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-primary/70">
                      Hint level {msg.hintLevel}
                    </p>
                  )}
                  {msg.text}
                </div>
              ))}
              {mentorLoading && (
                <div className="flex items-center gap-2 text-xs font-semibold text-navy/50">
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  Mentor is thinking…
                </div>
              )}
              {mentorError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-error-light p-3 text-xs font-semibold text-error"
                >
                  {mentorError}{" "}
                  <button
                    onClick={() => setMentorError(null)}
                    className="underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-navy/5 p-3">
              <div className="mb-2 flex items-center gap-2">
                <Sparkles size={13} className="text-lavender" aria-hidden="true" />
                <span className="text-[10px] font-bold uppercase tracking-wide text-navy/40">
                  Try asking
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Why isn't my score increasing?",
                  "What does += do?",
                  "Where should I look?",
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMentorQuestion(q)}
                    disabled={mentorLoading}
                    className="rounded-full bg-lavender-light px-3 py-1.5 text-[11px] font-bold text-primary hover:bg-lavender/25"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMentorQuestion(mentorInput);
                }}
              >
                <input
                  className="input flex-1 text-sm"
                  value={mentorInput}
                  onChange={(e) => setMentorInput(e.target.value)}
                  placeholder="Ask ILMU Mentor…"
                  aria-label="Ask ILMU Mentor a question"
                  disabled={mentorLoading}
                />
                <button
                  type="submit"
                  disabled={mentorLoading || !mentorInput.trim()}
                  className="btn-primary px-4"
                  aria-label="Send message"
                >
                  <Send size={15} aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
