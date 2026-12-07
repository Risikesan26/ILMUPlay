"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type {
  MissionProgress,
  Student,
  StudentSettings,
  ValidationResult,
  AchievementId,
  MissionStatus,
  ProgrammingConcept,
} from "./types";
import { missions, achievements, games } from "./game-data";

// ---------------------------------------------------------------------------
// Progress store: student, mission progress, XP, levels, achievements and
// settings. Persisted to localStorage so the demo journey survives refreshes.
// ---------------------------------------------------------------------------

const STORAGE_KEY = "ilmuplay.progress.v1";

const DEMO_STUDENT: Student = {
  id: "student-001",
  name: "Alex",
  avatar: "fox",
  xp: 0,
  level: "Beginner Coder",
  streak: 1,
};

const DEFAULT_SETTINGS: StudentSettings = {
  displayName: "Alex",
  avatar: "fox",
  preferredEditor: "blocks",
  soundEnabled: true,
  animationsEnabled: true,
};

function initialProgress(): Record<string, MissionProgress> {
  const map: Record<string, MissionProgress> = {};
  for (const mission of missions) {
    const unlocked =
      mission.prerequisites.length === 0 ||
      mission.prerequisites.some((p) => map[p]?.status === "completed");
    map[mission.id] = {
      studentId: DEMO_STUDENT.id,
      missionId: mission.id,
      status: unlocked ? "available" : "locked",
      attempts: 0,
      hintsUsed: 0,
      completedAt: null,
      xpEarned: 0,
      bestResult: null,
    };
  }
  return map;
}

interface PersistedState {
  student: Student;
  progress: Record<string, MissionProgress>;
  unlockedAchievements: AchievementId[];
  settings: StudentSettings;
  lastMissionId: string | null;
}

function loadState(): PersistedState {
  if (typeof window === "undefined") {
    return {
      student: { ...DEMO_STUDENT },
      progress: initialProgress(),
      unlockedAchievements: [],
      settings: { ...DEFAULT_SETTINGS },
      lastMissionId: null,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      // Merge with defaults so newly added missions appear for returning users.
      const merged = initialProgress();
      for (const id of Object.keys(merged)) {
        if (parsed.progress?.[id]) merged[id] = parsed.progress[id];
      }
      const mergedSettings = { ...DEFAULT_SETTINGS, ...parsed.settings };
      const parsedStudent = parsed.student ?? { ...DEMO_STUDENT };
      return {
        student: {
          ...parsedStudent,
          name: mergedSettings.displayName || parsedStudent.name,
          avatar: mergedSettings.avatar || parsedStudent.avatar,
        },
        progress: merged,
        unlockedAchievements: parsed.unlockedAchievements ?? [],
        settings: mergedSettings,
        lastMissionId: parsed.lastMissionId ?? null,
      };
    }
  } catch {
    // Corrupt storage: fall through to fresh demo state.
  }
  return {
    student: { ...DEMO_STUDENT },
    progress: initialProgress(),
    unlockedAchievements: [],
    settings: { ...DEFAULT_SETTINGS },
    lastMissionId: null,
  };
}

// ---------------------------------------------------------------------------
// Levels & concept mastery (derived, never stored as fake numbers)
// ---------------------------------------------------------------------------

const LEVELS: { name: Student["level"]; minXp: number }[] = [
  { name: "Beginner Coder", minXp: 0 },
  { name: "Code Explorer", minXp: 150 },
  { name: "Bug Detective", minXp: 350 },
  { name: "Debugging Master", minXp: 600 },
];

export function levelForXp(xp: number): Student["level"] {
  let current = LEVELS[0].name;
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) current = lvl.name;
  }
  return current;
}

function levelProgress(xp: number): { current: string; next: string | null; percent: number } {
  const idx = LEVELS.findIndex((l) => l.name === levelForXp(xp));
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] ?? null;
  if (!next) return { current: current.name, next: null, percent: 100 };
  const span = next.minXp - current.minXp;
  const into = xp - current.minXp;
  return {
    current: current.name,
    next: next.name,
    percent: Math.min(100, Math.round((into / span) * 100)),
  };
}

function computeUnlockedAchievements(
  progress: Record<string, MissionProgress>
): AchievementId[] {
  const completed = missions.filter((m) => progress[m.id]?.status === "completed");
  const ids: AchievementId[] = [];
  if (completed.length >= 1) ids.push("first-debug");
  if (progress["mission-01"]?.status === "completed") ids.push("first-mission");
  if (progress["mission-02"]?.status === "completed") ids.push("logic-explorer");
  if (completed.length >= 3) ids.push("three-missions");
  if (
    completed.some(
      (m) => progress[m.id].hintsUsed === 0
    )
  )
    ids.push("independent-debugger");
  if (
    completed.some(
      (m) => progress[m.id].hintsUsed === 0 && progress[m.id].attempts <= 1
    )
  )
    ids.push("hint-free-solver");
  if (completed.length >= 5) ids.push("debugging-champion");
  return ids;
}

function conceptMastery(
  progress: Record<string, MissionProgress>
): Record<ProgrammingConcept, number> {
  const byConcept: Record<ProgrammingConcept, { done: number; total: number }> = {
    variables: { done: 0, total: 0 },
    operators: { done: 0, total: 0 },
    conditions: { done: 0, total: 0 },
    loops: { done: 0, total: 0 },
    functions: { done: 0, total: 0 },
  };
  for (const m of missions) {
    const c = byConcept[m.programmingConcept];
    if (!c) continue;
    c.total += 1;
    if (progress[m.id]?.status === "completed") c.done += 1;
  }
  const out = {} as Record<ProgrammingConcept, number>;
  for (const [k, v] of Object.entries(byConcept)) {
    out[k as ProgrammingConcept] =
      v.total === 0 ? 0 : Math.round((v.done / v.total) * 100);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

export interface MissionCompletionOutcome {
  xpAwarded: number;
  newLevel: Student["level"] | null;
  newAchievements: AchievementId[];
}

interface ProgressContextValue {
  student: Student;
  progress: Record<string, MissionProgress>;
  settings: StudentSettings;
  unlockedAchievements: AchievementId[];
  lastMissionId: string | null;
  levelInfo: ReturnType<typeof levelProgress>;
  conceptMastery: Record<ProgrammingConcept, number>;
  /** Mission completion count across all games. */
  completedCount: number;
  gamesExplored: number;
  isMock: boolean;
  setLastMission: (missionId: string) => void;
  recordAttempt: (missionId: string) => void;
  recordHintUsed: (missionId: string) => void;
  /** Apply a *successful* validation result. Returns XP awarded etc. */
  completeMission: (
    missionId: string,
    result: ValidationResult
  ) => MissionCompletionOutcome;
  resetAllProgress: () => void;
  updateSettings: (patch: Partial<StudentSettings>) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  // Start from the server-safe default on both server and first client
  // render (prevents hydration mismatches), then hydrate persisted
  // progress after mount.
  const [state, setState] = useState<PersistedState>(() => ({
    student: { ...DEMO_STUDENT },
    progress: initialProgress(),
    unlockedAchievements: [],
    settings: { ...DEFAULT_SETTINGS },
    lastMissionId: null,
  }));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  // Skip persisting until the real state is loaded, so a fresh visitor's
  // storage is not overwritten with defaults.
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full/blocked: demo keeps working in-memory.
    }
  }, [state, hydrated]);

  const setLastMission = useCallback((missionId: string) => {
    setState((s) => ({ ...s, lastMissionId: missionId }));
  }, []);

  const recordAttempt = useCallback((missionId: string) => {
    setState((s) => {
      const mp = s.progress[missionId];
      if (!mp) return s;
      return {
        ...s,
        progress: {
          ...s.progress,
          [missionId]: {
            ...mp,
            attempts: mp.attempts + 1,
            status: mp.status === "available" ? "in-progress" : mp.status,
          },
        },
      };
    });
  }, []);

  const recordHintUsed = useCallback((missionId: string) => {
    setState((s) => {
      const mp = s.progress[missionId];
      if (!mp) return s;
      return {
        ...s,
        progress: {
          ...s.progress,
          [missionId]: { ...mp, hintsUsed: mp.hintsUsed + 1 },
        },
      };
    });
  }, []);

  const completeMission = useCallback(
    (missionId: string, result: ValidationResult): MissionCompletionOutcome => {
      const mission = missions.find((m) => m.id === missionId);
      const outcome: MissionCompletionOutcome = {
        xpAwarded: 0,
        newLevel: null,
        newAchievements: [],
      };

      setState((s) => {
        const mp = s.progress[missionId];
        if (!mp || !mission) return s;

        // Duplicate protection: first completion only.
        const isFirstCompletion = mp.status !== "completed";
        const xpAwarded = isFirstCompletion ? mission.xpReward : 0;

        const progress = { ...s.progress, [missionId]: {
          ...mp,
          status: "completed",
          completedAt: new Date().toISOString(),
          bestResult: result,
          xpEarned: isFirstCompletion ? mission.xpReward : mp.xpEarned,
        } as MissionProgress };

        // Unlock the next mission(s) whose prerequisites are now met.
        for (const m of missions) {
          if (progress[m.id]?.status === "locked") {
            const ready =
              m.prerequisites.length > 0 &&
              m.prerequisites.every((p) => progress[p]?.status === "completed");
            if (ready) {
              progress[m.id] = { ...progress[m.id], status: "available" };
            }
          }
        }

        const newXp = s.student.xp + xpAwarded;
        const newLevel = levelForXp(newXp);
        outcome.xpAwarded = xpAwarded;
        outcome.newLevel =
          newLevel !== s.student.level && xpAwarded > 0 ? newLevel : null;

        const unlocked = computeUnlockedAchievements(progress);
        outcome.newAchievements = unlocked.filter(
          (a) => !s.unlockedAchievements.includes(a)
        );

        return {
          ...s,
          student: { ...s.student, xp: newXp, level: newLevel },
          progress,
          unlockedAchievements: unlocked,
        };
      });

      return outcome;
    },
    []
  );

  const resetAllProgress = useCallback(() => {
    setState({
      student: { ...DEMO_STUDENT },
      progress: initialProgress(),
      unlockedAchievements: [],
      settings: { ...DEFAULT_SETTINGS },
      lastMissionId: null,
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<StudentSettings>) => {
    setState((s) => ({
      ...s,
      settings: { ...s.settings, ...patch },
      student: {
        ...s.student,
        name: patch.displayName ?? s.student.name,
        avatar: patch.avatar ?? s.student.avatar,
      },
    }));
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      student: state.student,
      progress: state.progress,
      settings: state.settings,
      unlockedAchievements: state.unlockedAchievements,
      lastMissionId: state.lastMissionId,
      levelInfo: levelProgress(state.student.xp),
      conceptMastery: conceptMastery(state.progress),
      completedCount: missions.filter(
        (m) => state.progress[m.id]?.status === "completed"
      ).length,
      gamesExplored: games.filter((g) =>
        g.missionIds.some((id) => state.progress[id]?.attempts > 0)
      ).length,
      isMock: process.env.NODE_ENV !== "production",
      setLastMission,
      recordAttempt,
      recordHintUsed,
      completeMission,
      resetAllProgress,
      updateSettings,
    }),
    [
      state,
      setLastMission,
      recordAttempt,
      recordHintUsed,
      completeMission,
      resetAllProgress,
      updateSettings,
    ]
  );

  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error("useProgress must be used within <ProgressProvider>");
  }
  return ctx;
}

export { achievements };
export function missionStatusRank(status: MissionStatus): number {
  return { locked: 0, available: 1, "in-progress": 2, completed: 3 }[status];
}
