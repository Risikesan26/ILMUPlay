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
  /** Only `available` games can be launched; `coming-soon` is showcased only. */
  availability: "available" | "coming-soon";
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
  /** Broken code the mission opens with in the connected workbench. */
  initialCode: string;
  hints: Hint[];
  xpReward: number;
  difficulty: Difficulty;
  prerequisites: string[];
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
// Validation
// ---------------------------------------------------------------------------

/**
 * The verdict Go reports after running a mission test against the student's
 * submitted code on the phone.
 */
export interface ValidationResult {
  missionId: string;
  passed: boolean;
  message: string;
  testsPassed: number;
  totalTests: number;
  nextMissionUnlocked: boolean;
  failures?: string[];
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
