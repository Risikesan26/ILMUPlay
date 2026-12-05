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

// ---------------------------------------------------------------------------
// Learning analytics — the pedagogy side of ILMUplay.
//
// Tracks the six-stage learning cycle per mission, NOT bug-fix counts:
//   UNDERSTAND  concept check passed in the interactive lesson
//   APPLY       original bug fixed on Go (relayed result)
//   MASTER      independent challenge passed on Go (relayed result)
// plus fine-grained events: prediction answers (correct / incorrect), hints
// used, and debug attempts. Bugs fixed are never treated as knowledge.
// ---------------------------------------------------------------------------

const STORAGE_KEY = "ilmuplay.learning.v1";

export type LearningStage = "understand" | "apply" | "master";

export type MissionLearning = {
  missionId: string;
  understand: {
    lessonCompleted: boolean;
    conceptCheckPassed: boolean;
    conceptCheckAttempts: number;
  };
  apply: {
    debugAttempts: number;
    hintsUsed: number;
    fixed: boolean;
  };
  master: {
    challengeAttempts: number;
    challengePassed: boolean;
  };
};

export type PredictionEvent = {
  at: number;
  missionId: string;
  question: string;
  correct: boolean;
  attempts: number;
};

export type LearningSnapshot = {
  schemaVersion: 1;
  missions: Record<string, MissionLearning>;
  predictions: PredictionEvent[];
  conceptsIntroduced: string[];
};

const EMPTY_MISSION = (missionId: string): MissionLearning => ({
  missionId,
  understand: { lessonCompleted: false, conceptCheckPassed: false, conceptCheckAttempts: 0 },
  apply: { debugAttempts: 0, hintsUsed: 0, fixed: false },
  master: { challengeAttempts: 0, challengePassed: false },
});

function emptySnapshot(): LearningSnapshot {
  return { schemaVersion: 1, missions: {}, predictions: [], conceptsIntroduced: [] };
}

function load(): LearningSnapshot {
  if (typeof window === "undefined") return emptySnapshot();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LearningSnapshot>;
      const missions: Record<string, MissionLearning> = {};
      for (const [id, value] of Object.entries(parsed.missions ?? {})) {
        missions[id] = { ...EMPTY_MISSION(id), ...value };
      }
      return {
        schemaVersion: 1,
        missions,
        predictions: Array.isArray(parsed.predictions) ? parsed.predictions : [],
        conceptsIntroduced: Array.isArray(parsed.conceptsIntroduced) ? parsed.conceptsIntroduced : [],
      };
    }
  } catch {
    // corrupt storage: start fresh, never crash the lesson
  }
  return emptySnapshot();
}

interface LearningContextValue {
  snapshot: LearningSnapshot;
  hydrated: boolean;
  mission: (missionId: string) => MissionLearning;
  /** LEARN: the student opened/finished the interactive lesson. */
  recordLessonCompleted: (missionId: string) => void;
  /** LEARN→UNDERSTAND: concept check answer (each attempt recorded). */
  recordConceptCheck: (missionId: string, passed: boolean) => void;
  /** PREDICT: one prediction exercise outcome. */
  recordPrediction: (missionId: string, question: string, correct: boolean, attempts: number) => void;
  /** DEBUG: one Run Code submission (APPLY attempts). */
  recordDebugAttempt: (missionId: string) => void;
  /** Mentor hint requested during DEBUG. */
  recordHintUsed: (missionId: string) => void;
  /** APPLY confirmed: Go reported the original fix passing. */
  recordMissionFixed: (missionId: string) => void;
  /** MASTER confirmed: Go graded the independent challenge as passed. */
  recordChallengePassed: (missionId: string) => void;
  /** MASTER attempt submitted (Go will grade it). */
  recordChallengeAttempt: (missionId: string) => void;
  /** Concept first introduced (analytics only). */
  recordConceptIntroduced: (concept: string) => void;
  resetLearning: () => void;
}

const LearningContext = createContext<LearningContextValue | null>(null);

export function LearningProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<LearningSnapshot>(emptySnapshot);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSnapshot(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // storage full/blocked: analytics stay in memory
    }
  }, [snapshot, hydrated]);

  const patch = useCallback(
    (missionId: string, updater: (m: MissionLearning) => MissionLearning) => {
      setSnapshot((s) => ({
        ...s,
        missions: {
          ...s.missions,
          [missionId]: updater(s.missions[missionId] ?? EMPTY_MISSION(missionId)),
        },
      }));
    },
    []
  );

  const recordLessonCompleted = useCallback(
    (missionId: string) => patch(missionId, (m) => ({ ...m, understand: { ...m.understand, lessonCompleted: true } })),
    [patch]
  );

  const recordConceptCheck = useCallback(
    (missionId: string, passed: boolean) =>
      patch(missionId, (m) => ({
        ...m,
        understand: {
          ...m.understand,
          conceptCheckAttempts: m.understand.conceptCheckAttempts + 1,
          conceptCheckPassed: m.understand.conceptCheckPassed || passed,
        },
      })),
    [patch]
  );

  const recordPrediction = useCallback(
    (missionId: string, question: string, correct: boolean, attempts: number) =>
      setSnapshot((s) => ({
        ...s,
        predictions: [...s.predictions, { at: Date.now(), missionId, question, correct, attempts }],
      })),
    []
  );

  const recordDebugAttempt = useCallback(
    (missionId: string) =>
      patch(missionId, (m) => ({ ...m, apply: { ...m.apply, debugAttempts: m.apply.debugAttempts + 1 } })),
    [patch]
  );

  const recordHintUsed = useCallback(
    (missionId: string) =>
      patch(missionId, (m) => ({ ...m, apply: { ...m.apply, hintsUsed: m.apply.hintsUsed + 1 } })),
    [patch]
  );

  const recordMissionFixed = useCallback(
    (missionId: string) => patch(missionId, (m) => ({ ...m, apply: { ...m.apply, fixed: true } })),
    [patch]
  );

  const recordChallengePassed = useCallback(
    (missionId: string) =>
      patch(missionId, (m) => ({ ...m, master: { ...m.master, challengePassed: true } })),
    [patch]
  );

  const recordChallengeAttempt = useCallback(
    (missionId: string) =>
      patch(missionId, (m) => ({ ...m, master: { ...m.master, challengeAttempts: m.master.challengeAttempts + 1 } })),
    [patch]
  );

  const recordConceptIntroduced = useCallback((concept: string) => {
    setSnapshot((s) =>
      s.conceptsIntroduced.includes(concept)
        ? s
        : { ...s, conceptsIntroduced: [...s.conceptsIntroduced, concept] }
    );
  }, []);

  const resetLearning = useCallback(() => setSnapshot(emptySnapshot()), []);

  const value = useMemo<LearningContextValue>(
    () => ({
      snapshot,
      hydrated,
      mission: (missionId) => snapshot.missions[missionId] ?? EMPTY_MISSION(missionId),
      recordLessonCompleted,
      recordConceptCheck,
      recordPrediction,
      recordDebugAttempt,
      recordHintUsed,
      recordMissionFixed,
      recordChallengePassed,
      recordChallengeAttempt,
      recordConceptIntroduced,
      resetLearning,
    }),
    [
      snapshot,
      hydrated,
      recordLessonCompleted,
      recordConceptCheck,
      recordPrediction,
      recordDebugAttempt,
      recordHintUsed,
      recordMissionFixed,
      recordChallengePassed,
      recordChallengeAttempt,
      recordConceptIntroduced,
      resetLearning,
    ]
  );

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error("useLearning must be used within <LearningProvider>");
  return ctx;
}
