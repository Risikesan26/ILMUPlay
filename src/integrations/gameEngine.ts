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
    this.mission = mission;

    // Progress check: locked missions refuse to load unless unlocked.
    if (
      mission.unlockCondition.requiresMissionCompleted &&
      this.progress &&
      !this.progress.isCompleted(gameIdSafe(mission.gameId), mission.unlockCondition.requiresMissionCompleted)
    ) {
      // locked missions can still be *previewed* but we report false so the
      // caller knows it is not playable yet.
      return false;
    }

    // Restore the student's last working program, or the mission's buggy code.
    const saved =
      this.progress?.getStudentProgram(mission.gameId, mission.missionId) ?? null;
    this.studentSource = saved ?? mission.initialProgram;
    this.studentProgram = safeParse(this.studentSource);
    this.applyProgramInternal(this.studentProgram);
    this.missionStartedAt = Date.now();
    return true;
  }

  startGame(): void {
    startRun(this.state, this.hooks);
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
      this.applyProgramInternal(program);
      if (this.mission) {
        this.emit('codeUpdated', {
          missionId: this.mission.missionId,
          sourceLength: code.length,
        });
      }
      return { ok: true };
    } catch (error) {
      // QA fix (stale-code validation): a failed apply must invalidate the
      // previous working program so Test Solution can never re-validate it.
      this.studentProgram = null;
      this.applyProgramInternal(null);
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
    if (!program || !this.mission) {
      this.hooks = defaultHooks;
      return;
    }
    this.hooks = createProgramHooks(
      program,
      { missionSeamFunctions: [this.mission.seamFunction] },
      (error) => {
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
      },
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
   * QA fix (stale-code validation): Test Solution must validate the CURRENT
   * editor contents. An optional `source` argument lets the caller pass the
   * live editor text explicitly; if omitted, the last applied source is
   * used. When the current text fails to parse, validation stops with the
   * syntax error — it never silently reuses an earlier valid program.
   */
  validateSolution(source?: string): ValidationResult | null {
    if (!this.mission) return null;
    const code = source ?? this.studentSource;
    let result: ValidationResult;
    if (code === this.studentSource && this.studentProgram) {
      // the AST matches this exact source (applied via applyStudentCode)
      result = validateSolution(this.mission, this.studentProgram);
    } else {
      // fresh text (or Blockly JSON): parse it now; syntax errors surface
      result = validateSolution(this.mission, code);
    }
    this.progress?.recordAttempt(this.mission.gameId, this.mission.missionId);
    this.emit('validationCompleted', result);
    if (result.passed && this.mission) {
      const elapsed = this.missionStartedAt ? Date.now() - this.missionStartedAt : 0;
      this.progress?.completeMission(
        this.mission.gameId,
        this.mission.missionId,
        code,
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
