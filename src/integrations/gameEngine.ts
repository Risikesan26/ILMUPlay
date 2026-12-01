/**
 * ILMUplayGameEngine — the reusable facade for embedding Wau Adventure (or
 * future games) inside another web application.
 *
 * This is the surface Risikesan's web platform and Blockly workspace code
 * against. It owns a core GameState and program hooks, exposes the API from
 * WEB_INTEGRATION.md, and emits typed events. It has NO dependency on Phaser,
 * the DOM, or the standalone iPhone UI.
 */

import { EventEmitter } from './events';
import {
  GameState,
  GameProgramHooks,
  InputState,
  NEUTRAL_INPUT,
  createGameState,
  startRun,
  tick,
  defaultHooks,
  GAME_ID,
} from '../core/engine';
import { createProgramHooks } from '../core/programHooks';
import { Program, deserializeProgram, serializeProgram } from '../runtime/ast';
import { parseProgram } from '../runtime/parser';
import { Mission, MISSIONS } from '../missions/missions';
import { validateSolution, ValidationResult } from '../validation/validator';
import { ProgressStore } from '../storage/progress';

export type GameEventType =
  | 'gameStarted'
  | 'gamePaused'
  | 'gameResumed'
  | 'gameOver'
  | 'bugDiscovered'
  | 'codeUpdated'
  | 'validationCompleted'
  | 'missionCompleted'
  | 'scoreChanged'
  | 'lifeLost'
  | 'programError';

export type GameEventPayload = {
  gameStarted: { gameId: string };
  gamePaused: { frame: number };
  gameResumed: { frame: number };
  gameOver: { finalScore: number };
  bugDiscovered: { missionId: string; reason: string };
  codeUpdated: { missionId: string; sourceLength: number };
  validationCompleted: ValidationResult;
  missionCompleted: { missionId: string; completedAt: number };
  scoreChanged: { score: number; delta: number };
  lifeLost: { lives: number };
  programError: {
    fnName: string;
    message: string;
    isLoop: boolean;
    paused: boolean;
  };
};

export class TypedGameEventEmitter extends EventEmitter<GameEventType> {}

export type EngineOptions = {
  progressStore?: ProgressStore;
};

export class ILMUplayGameEngine {
  readonly gameId: string = GAME_ID;
  private state: GameState;
  private hooks: GameProgramHooks = defaultHooks;
  private input: InputState = { ...NEUTRAL_INPUT };
  private mission: Mission | null = null;
  private studentProgram: Program | null = null;
  private studentSource = '';
  /**
   * QA fix (stale validation API): the CURRENT student draft's validity.
   * - 'valid'   — studentSource parses and is the active program
   * - 'invalid' — the last applyStudentCode FAILED; studentSource holds the
   *   broken draft text and studentProgram is null. validateSolution() must
   *   fail with a syntax error, never fall back to an earlier submission.
   * - 'none'    — no draft applied yet (mission just loaded).
   */
  private draftState: 'valid' | 'invalid' | 'none' = 'none';
  /**
   * Last-known-good program for GAMEPLAY recovery only: when a draft fails
   * mid-play we keep the mission's seams on the saved program so the game
   * stays playable — but validation NEVER uses it for the current answer.
   */
  private lastGoodProgram: Program | null = null;
  private events: TypedGameEventEmitter;
  private progress: ProgressStore | null;
  private missionStartedAt: number | null = null;

  constructor(options: EngineOptions = {}) {
    this.state = createGameState();
    this.events = new TypedGameEventEmitter();
    this.progress = options.progressStore ?? null;
  }

  /** Subscribe to typed game events. Returns an unsubscribe function. */
  on<K extends GameEventType>(type: K, listener: (payload: GameEventPayload[K]) => void): () => void {
    return this.events.on(type, listener as (payload: unknown) => void);
  }

  // -- lifecycle ------------------------------------------------------------

  loadGame(gameId: string): boolean {
    return gameId === GAME_ID;
  }

  /** Available missions for the loaded game (ordered by difficulty). */
  listMissions(): Mission[] {
    return MISSIONS;
  }

  loadMission(missionId: string): boolean {
    const mission = MISSIONS.find((m) => m.missionId === missionId);
    if (!mission) return false;

    // QA fix (transactional load): a rejected load must not change the
    // current mission, program, hooks, progress, or AI context.
    if (
      mission.unlockCondition.requiresMissionCompleted &&
      this.progress &&
      !this.progress.isCompleted(gameIdSafe(mission.gameId), mission.unlockCondition.requiresMissionCompleted)
    ) {
      return false;
    }

    this.mission = mission;

    // QA fix (AST restoration): restore from the versioned record — text
    // first (parsed as JavaScript), else the stored AST deserialized
    // directly. Never parse serialized JSON as JavaScript source.
    const record = this.progress?.getProgramRecord(mission.gameId, mission.missionId) ?? null;
    if (record) {
      const restored = restoreProgramRecord(record);
      this.studentProgram = restored.program;
      this.studentSource = restored.source;
    } else {
      this.studentSource = mission.initialProgram;
      this.studentProgram = safeParse(this.studentSource);
    }
    this.draftState = this.studentProgram ? 'valid' : 'invalid';
    // the restored program is also the gameplay-recovery baseline
    this.lastGoodProgram = this.studentProgram;
    this.applyProgramInternal(this.studentProgram);
    this.missionStartedAt = Date.now();
    // QA fix (fresh AI context): mission transitions clear stale feedback.
    this.lastValidation = null;
    this.lastValidationFailures = [];
    return true;
  }

  /** Clear the active mission for Free Flight (all repaired mechanics). */
  clearMission(): void {
    this.mission = null;
    this.studentProgram = null;
    this.studentSource = '';
    this.draftState = 'none';
    // keep lastGoodProgram semantics: cleared missions' saved programs
    // still drive their seams via applyProgramInternal(null)
    this.lastValidation = null;
    this.lastValidationFailures = [];
    this.applyProgramInternal(null);
  }

  startGame(): void {
    startRun(this.state, this.hooks);
    // forward any discovery events pushed during the run start (e.g. the
    // Mission 4 wrong-wave-count check) so listeners hear them immediately
    this.drainEvents();
    this.emit('gameStarted', { gameId: this.gameId });
  }

  pauseGame(): void {
    if (this.state.status === 'playing') {
      this.state.status = 'paused';
      this.emit('gamePaused', { frame: this.state.frame });
    }
  }

  resumeGame(): void {
    if (this.state.status === 'paused') {
      this.state.status = 'playing';
      this.emit('gameResumed', { frame: this.state.frame });
    }
  }

  resetGame(): void {
    this.state = createGameState();
    startRun(this.state, this.hooks);
    this.drainEvents();
    this.emit('gameStarted', { gameId: this.gameId });
  }

  destroyGame(): void {
    this.events.removeAll();
    this.state = createGameState();
    this.studentProgram = null;
    this.studentSource = '';
    this.mission = null;
  }

  // -- input ----------------------------------------------------------------

  setInput(input: Partial<InputState>): void {
    this.input = { ...NEUTRAL_INPUT, ...input };
  }

  /** Advance the simulation one fixed frame. The Phaser scene calls this. */
  step(): void {
    if (this.state.status !== 'playing') return;
    const scoreBefore = this.state.score;
    const livesBefore = this.state.lives;
    tick(this.state, this.input, this.hooks);

    this.drainEvents();

    if (this.state.score !== scoreBefore) {
      this.emit('scoreChanged', { score: this.state.score, delta: this.state.score - scoreBefore });
    }
    if (this.state.lives < livesBefore) {
      this.emit('lifeLost', { lives: this.state.lives });
    }
    const statusAfter: string = this.state.status;
    if (statusAfter === 'gameover') {
      this.progress?.recordBestScore(this.gameId, this.state.score);
      this.emit('gameOver', { finalScore: this.state.score });
    }
  }

  private drainEvents(): void {
    const queued = this.state.events;
    this.state.events = [];
    for (const event of queued) {
      if (event.type === 'bugTriggered') {
        this.emit('bugDiscovered', { missionId: event.missionId, reason: event.reason });
      }
    }
  }

  // -- student code ---------------------------------------------------------

  /** Text-based editor path: parse source and apply. Throws ParseError. */
  applyStudentCode(code: string): { ok: boolean; error?: string } {
    try {
      const program = parseProgram(code);
      this.studentSource = code;
      this.studentProgram = program;
      this.draftState = 'valid';
      this.applyProgramInternal(program);
      if (this.mission) {
        this.emit('codeUpdated', {
          missionId: this.mission.missionId,
          sourceLength: code.length,
        });
      }
      return { ok: true };
    } catch (error) {
      // QA fix (stale validation API): a failed apply invalidates the
      // CURRENT draft. studentSource holds the broken text, the parsed
      // program is dropped, and validateSolution() will report a syntax
      // failure — it can never silently re-validate an earlier submission.
      this.studentSource = code;
      this.studentProgram = null;
      this.draftState = 'invalid';
      // gameplay recovery: keep the last-known-good program on the seams so
      // the game stays playable while the student fixes their draft
      this.applyProgramInternal(this.lastGoodProgram);
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  /** Blockly path: apply an instruction/AST program directly. */
  applyProgram(program: Program | string): boolean {
    const parsed =
      typeof program === 'string'
        ? deserializeProgram(program)
        : program;
    if (!parsed) return false;
    this.studentProgram = parsed;
    this.studentSource = serializeProgram(parsed);
    this.draftState = 'valid';
    this.applyProgramInternal(parsed);
    if (this.mission) {
      this.emit('codeUpdated', {
        missionId: this.mission.missionId,
        sourceLength: this.studentSource.length,
      });
    }
    return true;
  }

  /** Misbehaving code must never take the whole game down. */
  private applyProgramInternal(program: Program | null): void {
    // QA fix (mission progression): previously repaired student programs
    // stay active in later missions. Every COMPLETED mission's saved program
    // is re-applied on its own seam — the engine never silently replaces a
    // student's solution with the built-in reference behaviour.
    const seamSources: string[] = [];
    if (this.progress) {
      for (const completed of MISSIONS) {
        // skip the CURRENT mission (its program is applied separately);
        // in Free Flight (mission === null) every completed mission applies
        if (this.mission && completed.missionId === this.mission.missionId) continue;
        if (!this.progress.isCompleted(completed.gameId, completed.missionId)) continue;
        const record = this.progress.getProgramRecord(completed.gameId, completed.missionId);
        const restored = record ? restoreProgramRecord(record) : null;
        if (restored && restored.program) {
          seamSources.push(restored.source);
        }
      }
    }

    const onProgramError: NonNullable<Parameters<typeof createProgramHooks>[2]> = (error) => {
      // QA fix: student code that fails during live play must pause the
      // game safely instead of crashing or freezing the loop.
      const wasPlaying = this.state.status === 'playing';
      if (wasPlaying) this.pauseGame();
      this.emit('programError', {
        fnName: error.fnName,
        message: error.message,
        isLoop: error.isLoop,
        paused: wasPlaying,
      });
    };

    if (!this.mission) {
      // Free Flight: repaired programs keep driving their seams; anything
      // without a saved program uses the reference behaviour.
      const programs = parseAll(seamSources);
      this.hooks = programs.length
        ? createProgramHooks(
            mergePrograms(programs),
            { missionSeamFunctions: programs.flatMap((p) => p.functions.map((fn) => fn.name)) },
            onProgramError,
          )
        : defaultHooks;
      return;
    }

    if (!program) {
      // current mission has no valid program — earlier seams still apply
      const programs = parseAll(seamSources);
      this.hooks = programs.length
        ? createProgramHooks(
            mergePrograms(programs),
            { missionSeamFunctions: programs.flatMap((p) => p.functions.map((fn) => fn.name)) },
            onProgramError,
          )
        : defaultHooks;
      return;
    }

    // combine the current mission's program with earlier repaired ones
    const earlier = parseAll(seamSources);
    const combined = mergePrograms([program, ...earlier]);
    this.hooks = createProgramHooks(
      combined,
      {
        missionSeamFunctions: [
          this.mission.seamFunction,
          ...earlier.map((p) => p.functions.map((fn) => fn.name)).flat(),
        ],
      },
      onProgramError,
    );
  }

  getStudentCode(): string {
    return this.studentSource;
  }

  getStudentProgram(): Program | null {
    return this.studentProgram;
  }

  // -- validation -----------------------------------------------------------

  /**
   * QA fix (stale validation API): validation always targets the CURRENT
   * draft. An optional `source` validates that exact text; with no
   * argument, the last-applied draft is used — and if that draft FAILED to
   * apply (draftState 'invalid'), validation returns a syntax failure
   * instead of silently accepting the last-known-good program.
   */
  validateSolution(source?: string): ValidationResult | null {
    if (!this.mission) return null;
    const code = source ?? this.studentSource;

    // invalid draft: never fall back to the earlier submission
    if (source === undefined && this.draftState === 'invalid') {
      const failed: ValidationResult = {
        missionId: this.mission.missionId,
        passed: false,
        passedTests: 0,
        totalTests: this.mission.validationScenarios.length,
        expectedBehaviour: this.mission.expectedBehaviour,
        actualBehaviour: 'Your current code has a syntax error, so it cannot be tested yet.',
        errorCategory: 'syntax',
        feedback: 'Fix the code first: press Run Code to see the exact error.',
        scenarioResults: [],
      };
      this.progress?.recordAttempt(this.mission.gameId, this.mission.missionId);
      this.emit('validationCompleted', failed);
      return failed;
    }
    // no draft at all: validate the mission's current program text
    if (source === undefined && this.draftState === 'none' && this.studentProgram === null) {
      const failed: ValidationResult = {
        missionId: this.mission.missionId,
        passed: false,
        passedTests: 0,
        totalTests: this.mission.validationScenarios.length,
        expectedBehaviour: this.mission.expectedBehaviour,
        actualBehaviour: 'No student code has been submitted yet.',
        errorCategory: 'missing-function',
        feedback: 'Write or apply your code first, then press Test Solution.',
        scenarioResults: [],
      };
      this.emit('validationCompleted', failed);
      return failed;
    }

    let result: ValidationResult;
    let validatedProgram: Program | null = null;
    if (code === this.studentSource && this.studentProgram) {
      // the AST matches this exact source (applied via applyStudentCode)
      validatedProgram = this.studentProgram;
      result = validateSolution(this.mission, this.studentProgram);
    } else {
      // fresh text (or Blockly JSON): parse it now; syntax errors surface
      result = validateSolution(this.mission, code);
      if (result.errorCategory !== 'syntax') {
        validatedProgram = safeParse(code);
      }
    }
    this.progress?.recordAttempt(this.mission.gameId, this.mission.missionId);
    this.emit('validationCompleted', result);
    if (result.passed && this.mission) {
      const elapsed = this.missionStartedAt ? Date.now() - this.missionStartedAt : 0;
      // QA fix (AST persistence): save BOTH the text and the serialized AST
      // so text and block editors can restore this solution reliably.
      this.progress?.completeMission(
        this.mission.gameId,
        this.mission.missionId,
        {
          version: 1,
          format: 'text',
          text: code,
          ast: validatedProgram ? serializeProgram(validatedProgram) : null,
        },
        elapsed,
      );
      this.emit('missionCompleted', {
        missionId: this.mission.missionId,
        completedAt: Date.now(),
      });
    }
    return result;
  }

  // -- introspection ---------------------------------------------------------

  getGameState(): GameState {
    return this.state;
  }

  /** Snapshot without event queues (safe for React state / JSON). */
  getGameSnapshot(): GameState {
    return JSON.parse(JSON.stringify({ ...this.state, events: [] })) as GameState;
  }

  getMissionContext(): MissionContext | null {
    if (!this.mission) return null;
    // QA fix (fresh AI context): built at CALL time so hint requests always
    // see the current mission, live editor contents, and latest validation
    // results — never a stale snapshot from a previous mission.
    return {
      currentGame: this.mission.gameId,
      currentMission: this.mission.missionId,
      missionTitle: this.mission.title,
      programmingConcept: this.mission.programmingConcept,
      learningObjective: this.mission.learningObjective,
      studentCode: this.studentSource,
      expectedBehaviour: this.mission.expectedBehaviour,
      observedBehaviour: this.mission.observedBehaviour,
      validationFailures: this.lastValidationFailures,
      attempts: this.progress
        ? this.progress.get().games[this.mission.gameId]?.missions[this.mission.missionId]?.attempts ?? 0
        : 0,
      lastValidation: this.lastValidation,
    };
  }

  getProgress(): ProgressStore | null {
    return this.progress;
  }

  private lastValidation: ValidationResult | null = null;
  private lastValidationFailures: string[] = [];

  private emit<K extends GameEventType>(type: K, payload: GameEventPayload[K]): void {
    if (type === 'validationCompleted') {
      const result = payload as ValidationResult;
      this.lastValidation = result;
      this.lastValidationFailures = result.scenarioResults
        .filter((s) => !s.passed)
        .map((s) => `${s.name}: ${s.actual}`);
    }
    this.events.emit(type, payload as unknown);
  }
}

function gameIdSafe(id: string): string {
  return id || GAME_ID;
}

function safeParse(source: string): Program | null {
  try {
    return parseProgram(source);
  } catch {
    return null;
  }
}

/** Restore a saved program record: AST deserialization with text fallback. */
function restoreProgramRecord(record: {
  text: string | null;
  ast: string | null;
}): { program: Program | null; source: string } {
  // 1) stored AST (block-based solutions): deserialize directly — parsing
  //    serialized JSON as JavaScript is the defect this fixes
  if (record.ast) {
    const program = deserializeProgram(record.ast);
    if (program) {
      // prefer the original student text for the editor when it is real
      // JavaScript; otherwise the editor shows the serialized AST
      const textIsJs = record.text !== null && safeParse(record.text) !== null;
      return { program, source: textIsJs ? record.text! : record.ast };
    }
  }
  // 2) text (text-based solutions): parse as JavaScript
  if (record.text !== null) {
    const program = safeParse(record.text);
    if (program) return { program, source: record.text };
  }
  return { program: null, source: record.text ?? record.ast ?? '' };
}

/** Parse many sources, dropping any that fail (never throw here). */
function parseAll(sources: string[]): Program[] {
  const programs: Program[] = [];
  for (const source of sources) {
    const parsed = safeParse(source);
    if (parsed) programs.push(parsed);
  }
  return programs;
}

/** Combine programs: earlier definitions win only if later ones omit them. */
function mergePrograms(programs: Program[]): Program {
  const functions = new Map<string, Program['functions'][number]>();
  // later programs (current mission) take priority for the same fn name
  for (const program of programs) {
    for (const fn of program.functions) {
      functions.set(fn.name, fn);
    }
  }
  return { kind: 'Program', functions: [...functions.values()] };
}

// Re-exported for AI_INTEGRATION.md consumers.
export type MissionContext = {
  currentGame: string;
  currentMission: string;
  missionTitle: string;
  programmingConcept: string;
  learningObjective: string;
  studentCode: string;
  expectedBehaviour: string;
  observedBehaviour: string;
  validationFailures: string[];
  attempts: number;
  lastValidation: ValidationResult | null;
};
