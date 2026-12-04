// ---------------------------------------------------------------------------
// ILMUplay core domain types. Centralised and shared across all modules.
// ---------------------------------------------------------------------------

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type ProgrammingConcept =
  | "variables"
  | "operators"
  | "conditions"
  | "loops"
  | "functions";

export type MissionStatus = "locked" | "available" | "in-progress" | "completed";

export type StudentLevel =
  | "Beginner Coder"
  | "Code Explorer"
  | "Bug Detective"
  | "Debugging Master";

export interface Student {
  id: string;
  name: string;
  avatar: string; // emoji-free: named avatar key, rendered by <StudentAvatar/>
  xp: number;
  level: StudentLevel;
  streak: number;
}

export interface Game {
  id: string;
  title: string;
  tagline: string;
  description: string;
  thumbnail: string; // key used by <GameArt/> to render inline artwork
  difficulty: Difficulty;
  missionIds: string[];
  concepts: ProgrammingConcept[];
  accent: "primary" | "lavender" | "orange";
}

export interface Hint {
  text: string;
}

export interface Mission {
  id: string;
  gameId: string;
  order: number;
  title: string;
  description: string;
  objective: string;
  programmingConcept: ProgrammingConcept;
  bugDescription: string;
  expectedBehaviour: string;
  /** Broken code shown in the text editor (JS-like subset). */
  initialCode: string;
  /** Broken program in the shared IR used by both editors. */
  initialIr: MissionProgram;
  hints: Hint[];
  xpReward: number;
  difficulty: Difficulty;
  prerequisites: string[];
  /** Deterministic checks used by the (mock) validation service. */
  validationRules: ValidationRule[];
}

export interface MissionProgress {
  studentId: string;
  missionId: string;
  status: MissionStatus;
  attempts: number;
  hintsUsed: number;
  completedAt: string | null;
  xpEarned: number;
  bestResult: ValidationResult | null;
}

// ---------------------------------------------------------------------------
// Shared code representation (IR) — the single source of truth edited by both
// the block editor and the text editor.
// ---------------------------------------------------------------------------

/** A statement in the supported game-code subset. */
export type IrStatement =
  | { kind: "assign"; target: string; op: "+=" | "-=" | "="; value: number }
  | { kind: "call"; name: string }
  | { kind: "if"; conditions: IrCondition[]; then: IrStatement[] }
  | {
      kind: "repeat";
      times: number;
      body: IrStatement[];
    };

export type IrComparison = ">" | "<" | ">=" | "<=" | "==" | "!=";

export interface IrCondition {
  left: string;
  comparison: IrComparison;
  right: string | number;
}

/** A function definition: name + body statements. */
export interface IrFunction {
  name: string;
  params: string[];
  body: IrStatement[];
}

export interface MissionProgram {
  functions: IrFunction[];
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/**
 * Deterministic validation rule. The production validator is owned by the
 * game-engine team; these rules drive the mock adapter so the frontend
 * contract is identical.
 */
export interface ValidationRule {
  id: string;
  description: string;
  check: "codeContains" | "codeNotContains" | "irStatementMatches";
  /** For codeContains / codeNotContains: plain text to look for. */
  text?: string;
  /** For irStatementMatches: function name and expected statement shapes. */
  functionName?: string;
  statementIndex?: number;
  /**
   * Partial statement match. For `repeat` statements, `minTimes` requires
   * `times >= minTimes`. `value`/`times` may also be exact numbers.
   */
  expected?: {
    kind?: IrStatement["kind"];
    target?: string;
    op?: string;
    value?: number;
    name?: string;
    comparison?: IrComparison;
    right?: string | number;
    times?: number;
    minTimes?: number;
  };
}

export interface ValidationResult {
  missionId: string;
  passed: boolean;
  message: string;
  testsPassed: number;
  totalTests: number;
  nextMissionUnlocked: boolean;
  failures?: string[];
}

export interface ValidationRequest {
  missionId: string;
  gameId: string;
  studentId: string;
  code: string;
  program: MissionProgram;
}

// ---------------------------------------------------------------------------
// Game engine events (ILMUplay Go)
// ---------------------------------------------------------------------------

export type GameEventType =
  | "GAME_STARTED"
  | "GAME_PAUSED"
  | "GAME_RESUMED"
  | "GAME_COMPLETED"
  | "COIN_COLLECTED"
  | "SCORE_UPDATED"
  | "PLAYER_DIED";

export interface GameEvent {
  type: GameEventType;
  timestamp: number;
  payload?: Record<string, unknown>;
}

export type GamePhase = "idle" | "running" | "paused" | "game-over" | "completed";

// ---------------------------------------------------------------------------
// ILMU Mentor
// ---------------------------------------------------------------------------

export interface MentorRequest {
  studentId: string;
  gameId: string;
  missionId: string;
  programmingConcept: ProgrammingConcept;
  currentCode: string;
  attemptCount: number;
  hintsRequested: number;
  studentQuestion: string;
}

export interface MentorResponse {
  message: string;
  hintLevel: number;
  isAnswerRevealed: boolean;
}

export interface MentorMessage {
  id: string;
  role: "student" | "mentor";
  text: string;
  hintLevel?: number;
}

// ---------------------------------------------------------------------------
// Achievements & gamification
// ---------------------------------------------------------------------------

export interface Achievement {
  id: string;
  name: string;
  description: string;
  requirement: string;
  icon: string; // key rendered by <AchievementBadge/>
  xpRequired?: never;
}

export type AchievementId =
  | "first-debug"
  | "first-mission"
  | "three-missions"
  | "independent-debugger"
  | "hint-free-solver"
  | "coin-collector"
  | "logic-explorer"
  | "debugging-champion";

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export interface StudentSettings {
  displayName: string;
  avatar: string;
  preferredEditor: "blocks" | "text";
  soundEnabled: boolean;
  animationsEnabled: boolean;
}

// ---------------------------------------------------------------------------
// Service adapter contracts (mock today, real endpoints later)
// ---------------------------------------------------------------------------

export interface GameEngineAdapter {
  initialiseGame(gameId: string, missionId: string, program: MissionProgram): void;
  runGame(): void;
  pauseGame(): void;
  restartGame(): void;
  updateGameCode(program: MissionProgram): void;
  subscribeToGameEvents(listener: (event: GameEvent) => void): () => void;
}

export interface ValidationAdapter {
  validateSolution(request: ValidationRequest): Promise<ValidationResult>;
}

export interface MentorAdapter {
  sendMessage(request: MentorRequest): Promise<MentorResponse>;
  requestHint(request: Omit<MentorRequest, "studentQuestion">): Promise<MentorResponse>;
}
