import type {
  GameEvent,
  GameEventType,
  MissionProgram,
  IrStatement,
  ValidationRequest,
  ValidationResult,
  ValidationRule,
  MentorRequest,
  MentorResponse,
  GameEngineAdapter,
  ValidationAdapter,
  MentorAdapter,
} from "../types";
import { getMission } from "../game-data";
import { programToText } from "../ir-compiler";

// ---------------------------------------------------------------------------
// MOCK ADAPTERS (development only).
//
// These simulate the contracts of the three external systems:
//   - ILMUplay Go game engine (Dakshina)
//   - Deterministic validator  (Dakshina)
//   - ILMU Mentor RAG tutor    (Kirthiggan)
//
// Each mock deliberately mirrors the real request/response shape so switching
// to production endpoints means changing one factory call, no UI changes.
// In development mode the UI labels responses as simulated.
// ---------------------------------------------------------------------------

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Game engine mock: interprets the student's IR program so gameplay reflects
// the actual edited code (score += 0 really keeps the score at 0).
// ---------------------------------------------------------------------------

interface EngineState {
  running: boolean;
  paused: boolean;
  score: number;
  coinsCollected: number;
  playerDied: boolean;
  completed: boolean;
  program: MissionProgram | null;
  listeners: Set<(e: GameEvent) => void>;
}

export interface MockGameEngine extends GameEngineAdapter {
  getState(): EngineState;
  resetState(): void;
  collectCoin(): void;
  moveRight(): void;
  checkObstacle(): void;
  usePower(): void;
  die(): void;
  complete(): void;
}

function createMockGameEngine(): MockGameEngine {
  const state: EngineState = {
    running: false,
    paused: false,
    score: 0,
    coinsCollected: 0,
    playerDied: false,
    completed: false,
    program: null,
    listeners: new Set(),
  };

  function emit(type: GameEventType, payload?: Record<string, unknown>) {
    const event: GameEvent = { type, timestamp: Date.now(), payload };
    state.listeners.forEach((l) => l(event));
  }

  function findFunction(name: string) {
    return state.program?.functions.find((f) => f.name === name) ?? null;
  }

  /** Execute a function from the student program against engine state. */
  function runFunction(name: string) {
    const fn = findFunction(name);
    if (!fn) return;
    for (const stmt of fn.body) {
      runStatement(stmt);
    }
  }

  function runStatement(stmt: IrStatement) {
    switch (stmt.kind) {
      case "assign": {
        if (stmt.target === "score") {
          if (stmt.op === "+=") state.score += stmt.value;
          else if (stmt.op === "-=") state.score -= stmt.value;
          else state.score = stmt.value;
          emit("SCORE_UPDATED", { score: state.score });
        }
        break;
      }
      case "call":
        runFunction(stmt.name);
        break;
      case "repeat":
        for (let i = 0; i < stmt.times; i++) {
          stmt.body.forEach(runStatement);
        }
        break;
      case "if":
        // The mock treats conditions generically: hitObstacle fires PLAYER_DIED.
        stmt.then.forEach((s) => {
          if (s.kind === "call" && s.name === "hitObstacle") {
            if (evalCondition(stmt.conditions[0])) {
              runStatement(s);
            }
          } else {
            runStatement(s);
          }
        });
        break;
    }
  }

  function evalCondition(cond: {
    left: string;
    comparison: string;
    right: string | number;
  }): boolean {
    // In the mock world the engine is touching an obstacle during collision
    // checks, so isTouching === "yes" is true.
    if (cond.left === "isTouching") {
      const touching = "yes";
      const right = String(cond.right);
      switch (cond.comparison) {
        case "==":
          return touching === right;
        case "!=":
          return touching !== right;
        default:
          return touching === right;
      }
    }
    return false;
  }

  return {
    initialiseGame(_gameId: string, _missionId: string, program: MissionProgram) {
      state.program = program;
    },
    runGame() {
      state.running = true;
      state.paused = false;
      state.playerDied = false;
      emit("GAME_STARTED");
    },
    pauseGame() {
      if (state.running && !state.paused) {
        state.paused = true;
        emit("GAME_PAUSED");
      }
    },
    restartGame() {
      state.score = 0;
      state.coinsCollected = 0;
      state.playerDied = false;
      state.completed = false;
      state.running = true;
      state.paused = false;
      emit("GAME_STARTED");
    },
    updateGameCode(program: MissionProgram) {
      state.program = program;
    },
    subscribeToGameEvents(listener: (event: GameEvent) => void) {
      state.listeners.add(listener);
      return () => state.listeners.delete(listener);
    },
    // Mock-only extras used by the player UI -------------------------------
    getState() {
      return state;
    },
    resetState() {
      state.score = 0;
      state.coinsCollected = 0;
      state.running = false;
      state.paused = false;
      state.playerDied = false;
      state.completed = false;
    },
    // The canvas UI calls these to simulate gameplay input.
    collectCoin() {
      state.coinsCollected += 1;
      runFunction("collectCoin");
      emit("COIN_COLLECTED", {
        coins: state.coinsCollected,
        score: state.score,
      });
    },
    moveRight() {
      runFunction("moveRight");
    },
    checkObstacle() {
      runFunction("checkObstacle");
    },
    usePower() {
      runFunction("usePower");
    },
    die() {
      state.playerDied = true;
      state.running = false;
      emit("PLAYER_DIED");
    },
    complete() {
      state.completed = true;
      state.running = false;
      emit("GAME_COMPLETED", { score: state.score });
    },
  };
}

export const mockGameEngine = createMockGameEngine();

// ---------------------------------------------------------------------------
// Validation mock: runs the mission's deterministic rules against the
// student's code. The production validator is authoritative; this mock
// reproduces its contract 1:1.
// ---------------------------------------------------------------------------

function checkRule(rule: ValidationRule, request: ValidationRequest): boolean {
  switch (rule.check) {
    case "codeContains":
      return request.code.includes(rule.text ?? "");
    case "codeNotContains":
      return !request.code.includes(rule.text ?? "");
    case "irStatementMatches": {
      const fn = request.program.functions.find(
        (f) => f.name === rule.functionName
      );
      if (!fn) return false;
      const stmt = fn.body[rule.statementIndex ?? 0];
      if (!stmt) return false;
      const exp = rule.expected ?? {};
      if (exp.kind && stmt.kind !== exp.kind) return false;
      if (stmt.kind === "assign" && exp.kind !== "if" && exp.kind !== "repeat") {
        if (exp.target !== undefined && stmt.target !== exp.target) return false;
        if (exp.op !== undefined && stmt.op !== exp.op) return false;
        if (exp.value !== undefined && stmt.value !== exp.value) return false;
        return true;
      }
      if (stmt.kind === "call") {
        if (exp.name !== undefined && stmt.name !== exp.name) return false;
        return true;
      }
      if (stmt.kind === "repeat") {
        if (exp.times !== undefined && stmt.times !== exp.times) return false;
        if (exp.minTimes !== undefined && stmt.times < exp.minTimes)
          return false;
        return true;
      }
      if (stmt.kind === "if") {
        if (exp.comparison !== undefined || exp.right !== undefined) {
          const c = stmt.conditions[0];
          if (!c) return false;
          if (exp.comparison !== undefined && c.comparison !== exp.comparison)
            return false;
          if (exp.right !== undefined && c.right !== exp.right) return false;
        }
        return true;
      }
      return false;
    }
    default:
      return false;
  }
}

export const mockValidationAdapter: ValidationAdapter = {
  async validateSolution(request): Promise<ValidationResult> {
    await delay(900); // simulate network + test run

    const mission = getMission(request.missionId);
    if (!mission) {
      return {
        missionId: request.missionId,
        passed: false,
        message: "Unknown mission.",
        testsPassed: 0,
        totalTests: 0,
        nextMissionUnlocked: false,
        failures: ["Mission not found."],
      };
    }

    const results = mission.validationRules.map((rule) => ({
      rule,
      passed: checkRule(rule, request),
    }));
    const passedCount = results.filter((r) => r.passed).length;
    const allPassed = passedCount === results.length;

    return {
      missionId: mission.id,
      passed: allPassed,
      message: allPassed
        ? "Great job! Your fix works — all tests passed."
        : "Not quite yet. Keep investigating!",
      testsPassed: passedCount,
      totalTests: results.length,
      nextMissionUnlocked: allPassed,
      failures: results.filter((r) => !r.passed).map((r) => r.rule.description),
    };
  },
};

// ---------------------------------------------------------------------------
// ILMU Mentor mock: progressive, Socratic hints that never reveal the answer
// immediately. Mirrors Kirthiggan's request/response contract.
// ---------------------------------------------------------------------------

const conceptAnswers: Record<string, string> = {
  variables:
    "Every coin should add points to the score. What number does your code add?",
  operators:
    "Think about which direction the operator moves the value. What does -= do to x?",
  conditions:
    "A collision means the wau IS touching the obstacle. What should the condition compare?",
  loops:
    "repeat(1) runs its body exactly once. How many times do obstacles need to appear?",
  functions:
    "activateWindBoost knows how to boost, but nobody is calling it. Where should the call go?",
};

export const mockMentorAdapter: MentorAdapter = {
  async sendMessage(request: MentorRequest): Promise<MentorResponse> {
    await delay(700);

    // Progressive hinting: the more hints requested, the more specific.
    const hintLevel = Math.min(request.hintsRequested + 1, 3);
    const mission = getMission(request.missionId);
    const hints = mission?.hints ?? [];
    const generic = conceptAnswers[request.programmingConcept] ?? "";

    if (hintLevel === 1) {
      return {
        message: `Great question! Let's investigate together. ${
          hints[0]?.text ?? generic
        }`,
        hintLevel: 1,
        isAnswerRevealed: false,
      };
    }
    if (hintLevel === 2) {
      return {
        message: hints[1]?.text ?? generic,
        hintLevel: 2,
        isAnswerRevealed: false,
      };
    }
    return {
      message: `Okay, one more nudge! ${hints[2]?.text ?? generic} Remember — I believe you can find it!`,
      hintLevel: 3,
      isAnswerRevealed: false,
    };
  },

  async requestHint(request): Promise<MentorResponse> {
    await delay(600);
    const mission = getMission(request.missionId);
    const hints = mission?.hints ?? [];
    const level = Math.min(request.hintsRequested + 1, hints.length || 3);
    const text =
      hints[level - 1]?.text ??
      "Look at the line that changed — is it doing what you expect?";
    return {
      message: text,
      hintLevel: level,
      isAnswerRevealed: false,
    };
  },
};

// Export a helper for dev labelling
export const IS_MOCK = process.env.NODE_ENV !== "production";
export { programToText };
