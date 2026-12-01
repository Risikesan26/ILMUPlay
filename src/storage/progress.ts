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

export type MissionProgress = {
  missionId: string;
  completed: boolean;
  completedAt: number | null;
  attempts: number;
  hintLevelUsed: number;
  completionTimeMs: number | null;
  /** The student's program text that passed validation. */
  studentProgram: string | null;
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

  if (data.schemaVersion === SCHEMA_VERSION) {
    return {
      ...fresh,
      ...data,
      games: data.games ?? fresh.games,
    } as ProgressData;
  }
  // Future versions: merge known fields into the fresh shape so unknown
  // additions are dropped rather than crashing the app.
  return {
    ...fresh,
    currentGameId: data.currentGameId ?? fresh.currentGameId,
    currentMissionId: data.currentMissionId ?? null,
    games: data.games ?? fresh.games,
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
    studentProgram: string,
    completionTimeMs: number,
  ): void {
    const mission = this.mission(gameId, missionId);
    mission.completed = true;
    mission.completedAt = Date.now();
    mission.studentProgram = studentProgram;
    mission.completionTimeMs = completionTimeMs;
    this.save();
  }

  isCompleted(gameId: string, missionId: string): boolean {
    return this.mission(gameId, missionId).completed;
  }

  getStudentProgram(gameId: string, missionId: string): string | null {
    return this.mission(gameId, missionId).studentProgram;
  }

  completedMissionIds(gameId: string): string[] {
    const game = this.data.games[gameId];
    if (!game) return [];
    return Object.values(game.missions)
      .filter((m) => m.completed)
      .map((m) => m.missionId);
  }

  reset(): void {
    this.data = createEmptyProgress();
    if (this.backend) this.backend.removeItem(STORAGE_KEY);
    this.save();
  }
}
