/**
 * Anonymous local progress persistence.
 *
 * Versioned schema with migration so future updates do not corrupt existing
 * progress. No names, no accounts, no cloud — only gameplay data. The store
 * is deliberately decoupled from localStorage so tests can inject a memory
 * backend.
 */

export const STORAGE_KEY = 'ilmuplay-go:progress';
export const SCHEMA_VERSION = 1;

/** Pluggable persistence backend (tests use an in-memory map). */
export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryBackend implements StorageBackend {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

export function localStorageBackend(): StorageBackend | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // some privacy modes block localStorage entirely
  }
  return null;
}

/**
 * Versioned program storage (QA fix).
 *
 * A saved solution keeps BOTH representations so text and block-based
 * editors round-trip reliably:
 *   - `text`   — the student's source text (for the text editor)
 *   - `ast`    — serialized JSON AST (for Blockly restoration)
 *   - `format` — which editor produced it
 * Older progress files that stored a plain string migrate transparently.
 */
export type ProgramFormat = 'text' | 'ast';

export type ProgramRecord = {
  version: 1;
  format: ProgramFormat;
  /** Student source text (always populated when known). */
  text: string | null;
  /** Serialized JSON AST (populated for block-based solutions). */
  ast: string | null;
};

export function makeProgramRecord(
  text: string | null,
  ast: string | null,
  format: ProgramFormat,
): ProgramRecord {
  return { version: 1, format, text, ast };
}

/** Parse a stored program value: new envelope or legacy plain string. */
export function readProgramRecord(raw: unknown): ProgramRecord | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'string') {
    // legacy: plain text — treat as text-format program
    return { version: 1, format: 'text', text: raw, ast: null };
  }
  if (typeof raw === 'object') {
    const record = raw as Partial<ProgramRecord>;
    if (record.version === 1 && (record.text !== undefined || record.ast !== undefined)) {
      return {
        version: 1,
        format: record.format === 'ast' ? 'ast' : 'text',
        text: record.text ?? null,
        ast: record.ast ?? null,
      };
    }
  }
  return null;
}

export type MissionProgress = {
  missionId: string;
  completed: boolean;
  completedAt: number | null;
  attempts: number;
  hintLevelUsed: number;
  completionTimeMs: number | null;
  /** The student's program that passed validation (versioned record). */
  studentProgram: ProgramRecord | null;
  /** Learning-cycle mastery tracking (added in place; older files default). */
  mastery: {
    /** UNDERSTAND: concept check passed in the Studio lesson. */
    understood: boolean;
    understoodAt: number | null;
    /** MASTER: independent challenge passed on Go without hints. */
    challengePassed: boolean;
    challengePassedAt: number | null;
    challengeAttempts: number;
  };
};

export type GameProgress = {
  gameId: string;
  bestScore: number;
  missions: Record<string, MissionProgress>;
};

export type ProgressData = {
  schemaVersion: number;
  createdAt: number;
  updatedAt: number;
  currentGameId: string;
  currentMissionId: string | null;
  games: Record<string, GameProgress>;
};

export function createEmptyProgress(now = Date.now()): ProgressData {
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    currentGameId: 'wau-adventure',
    currentMissionId: null,
    games: {
      'wau-adventure': {
        gameId: 'wau-adventure',
        bestScore: 0,
        missions: {},
      },
    },
  };
}

/** Migrate older persisted shapes to the current schema. */
function migrate(raw: unknown, now: number): ProgressData {
  const fresh = createEmptyProgress(now);
  if (typeof raw !== 'object' || raw === null) return fresh;
  const data = raw as Partial<ProgressData>;
  if (typeof data.schemaVersion !== 'number') return fresh;

  // Normalise every mission's studentProgram into a ProgramRecord:
  // legacy files stored a plain string; the envelope is the current format.
  // Mastery fields are filled in for older files (defaults, not fake wins).
  const emptyMastery = (): MissionProgress['mastery'] => ({
    understood: false,
    understoodAt: null,
    challengePassed: false,
    challengePassedAt: null,
    challengeAttempts: 0,
  });
  const normaliseGames = (games: ProgressData['games']): ProgressData['games'] => {
    const result: ProgressData['games'] = {};
    for (const [gameId, game] of Object.entries(games ?? {})) {
      const missions: Record<string, MissionProgress> = {};
      for (const [missionId, mission] of Object.entries(game?.missions ?? {})) {
        missions[missionId] = {
          ...mission,
          studentProgram: readProgramRecord(mission.studentProgram),
          mastery: mission.mastery ? { ...emptyMastery(), ...mission.mastery } : emptyMastery(),
        };
      }
      result[gameId] = { gameId, bestScore: game?.bestScore ?? 0, missions };
    }
    return result;
  };

  if (data.schemaVersion === SCHEMA_VERSION) {
    return {
      ...fresh,
      ...data,
      games: normaliseGames(data.games ?? fresh.games),
    } as ProgressData;
  }
  // Future versions: merge known fields into the fresh shape so unknown
  // additions are dropped rather than crashing the app.
  return {
    ...fresh,
    currentGameId: data.currentGameId ?? fresh.currentGameId,
    currentMissionId: data.currentMissionId ?? null,
    games: normaliseGames(data.games ?? fresh.games),
  };
}

export class ProgressStore {
  private backend: StorageBackend | null;
  private data: ProgressData;

  constructor(backend: StorageBackend | null = localStorageBackend()) {
    this.backend = backend;
    this.data = this.load();
  }

  private load(): ProgressData {
    if (!this.backend) return createEmptyProgress();
    const raw = this.backend.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    try {
      return migrate(JSON.parse(raw), Date.now());
    } catch {
      // corrupted data should never break the app
      return createEmptyProgress();
    }
  }

  private save(): void {
    if (!this.backend) return;
    this.data.updatedAt = Date.now();
    try {
      this.backend.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // storage full or unavailable — keep playing without persistence
    }
  }

  get(): ProgressData {
    return this.data;
  }

  /** Snapshot for UI / integrations. */
  toJSON(): ProgressData {
    return JSON.parse(JSON.stringify(this.data)) as ProgressData;
  }

  private game(gameId: string): GameProgress {
    if (!this.data.games[gameId]) {
      this.data.games[gameId] = { gameId, bestScore: 0, missions: {} };
    }
    return this.data.games[gameId]!;
  }

  private mission(gameId: string, missionId: string): MissionProgress {
    const game = this.game(gameId);
    if (!game.missions[missionId]) {
      game.missions[missionId] = {
        missionId,
        completed: false,
        completedAt: null,
        attempts: 0,
        hintLevelUsed: 0,
        completionTimeMs: null,
        studentProgram: null,
        mastery: {
          understood: false,
          understoodAt: null,
          challengePassed: false,
          challengePassedAt: null,
          challengeAttempts: 0,
        },
      };
    }
    return game.missions[missionId]!;
  }

  setCurrentMission(gameId: string, missionId: string | null): void {
    this.data.currentGameId = gameId;
    this.data.currentMissionId = missionId;
    this.save();
  }

  recordAttempt(gameId: string, missionId: string): void {
    this.mission(gameId, missionId).attempts++;
    this.save();
  }

  recordHint(gameId: string, missionId: string, level: number): void {
    const mission = this.mission(gameId, missionId);
    mission.hintLevelUsed = Math.max(mission.hintLevelUsed, level);
    this.save();
  }

  recordBestScore(gameId: string, score: number): void {
    const game = this.game(gameId);
    if (score > game.bestScore) {
      game.bestScore = score;
      this.save();
    }
  }

  completeMission(
    gameId: string,
    missionId: string,
    program: ProgramRecord,
    completionTimeMs: number,
  ): void {
    const mission = this.mission(gameId, missionId);
    mission.completed = true;
    mission.completedAt = Date.now();
    mission.studentProgram = program;
    mission.completionTimeMs = completionTimeMs;
    this.save();
  }

  isCompleted(gameId: string, missionId: string): boolean {
    return this.mission(gameId, missionId).completed;
  }

  /** Saved program record (text + AST), or null. */
  getProgramRecord(gameId: string, missionId: string): ProgramRecord | null {
    const raw = this.mission(gameId, missionId).studentProgram;
    return readProgramRecord(raw);
  }

  /** Saved program as source text (legacy-compatible). */
  getStudentProgram(gameId: string, missionId: string): string | null {
    return this.getProgramRecord(gameId, missionId)?.text ?? null;
  }

  /** Saved program as a deserialized AST (Blockly restoration). */
  getStudentAst(gameId: string, missionId: string): string | null {
    return this.getProgramRecord(gameId, missionId)?.ast ?? null;
  }

  completedMissionIds(gameId: string): string[] {
    const game = this.data.games[gameId];
    if (!game) return [];
    return Object.values(game.missions)
      .filter((m) => m.completed)
      .map((m) => m.missionId);
  }

  // -- learning-cycle mastery --------------------------------------------------

  /** UNDERSTAND: concept check passed in the Studio lesson. */
  recordUnderstood(gameId: string, missionId: string): void {
    const mission = this.mission(gameId, missionId);
    if (mission.mastery.understood) return;
    mission.mastery.understood = true;
    mission.mastery.understoodAt = Date.now();
    this.save();
  }

  /** MASTER: the student's independent challenge attempt was graded on Go. */
  recordChallengeAttempt(gameId: string, missionId: string): void {
    this.mission(gameId, missionId).mastery.challengeAttempts++;
    this.save();
  }

  /** MASTER: the independent challenge passed (mastery credit). */
  recordChallengePassed(gameId: string, missionId: string): void {
    const mission = this.mission(gameId, missionId);
    mission.mastery.challengePassed = true;
    mission.mastery.challengePassedAt = Date.now();
    this.save();
  }

  isMastered(gameId: string, missionId: string): boolean {
    return this.mission(gameId, missionId).mastery.challengePassed;
  }

  reset(): void {
    this.data = createEmptyProgress();
    if (this.backend) this.backend.removeItem(STORAGE_KEY);
    this.save();
  }
}
