# ILMUplay Service Integration Contracts

This document defines the contracts between the ILMUplay frontend and the
three external components. Today every adapter is a **development mock**
(labelled "Simulated" in the UI). When the real endpoints are ready,
implement the same interfaces and switch the factory in
`src/lib/services/index.ts` — no UI changes are required.

Endpoint URLs are read from environment variables (never hardcoded, never
exposed keys):

```
NEXT_PUBLIC_GAME_ENGINE_URL    # ILMUplay Go engine (Dakshina)
NEXT_PUBLIC_VALIDATION_URL     # deterministic validator (Dakshina)
NEXT_PUBLIC_MENTOR_URL         # ILMU Mentor RAG tutor (Kirthiggan)
```

---

## 1. Game engine — `GameEngineAdapter`

The engine is owned by the game-engine team. The frontend only hosts it
through these calls:

| Method | Purpose |
|---|---|
| `initialiseGame(gameId, missionId, program)` | Load a mission with the student's code |
| `runGame()` / `pauseGame()` / `restartGame()` | Lifecycle control |
| `updateGameCode(program)` | Push edited code without restart |
| `subscribeToGameEvents(listener) → unsubscribe` | Event stream |

### Game events emitted by the engine

```ts
type GameEventType =
  | "GAME_STARTED" | "GAME_PAUSED" | "GAME_RESUMED"
  | "GAME_COMPLETED" | "COIN_COLLECTED" | "SCORE_UPDATED" | "PLAYER_DIED";

interface GameEvent {
  type: GameEventType;
  timestamp: number;
  payload?: Record<string, unknown>; // e.g. { score: 1, coins: 2 }
}
```

### Shared code representation (`MissionProgram`)

Both editors (Blockly blocks and Monaco text) edit the same IR:

```ts
interface MissionProgram {
  functions: {
    name: string;
    params: string[];
    body: IrStatement[];
  }[];
}

type IrStatement =
  | { kind: "assign"; target: string; op: "+=" | "-=" | "="; value: number }
  | { kind: "call"; name: string }
  | { kind: "if"; conditions: { left: string; comparison: string; right: string | number }[]; then: IrStatement[] }
  | { kind: "repeat"; times: number; body: IrStatement[] };
```

`src/lib/ir-compiler.ts` converts this IR to and from the textual subset
(`score += 1;`, `fly();`, `if (isTouching == "yes") { … }`,
`repeat (3) { … }`).

---

## 2. Validation — `ValidationAdapter`

Called by **Check Solution**. The backend is the single source of truth:
missions are never unlocked by frontend state alone.

**Request**

```ts
interface ValidationRequest {
  missionId: string;
  gameId: string;
  studentId: string;
  code: string;          // textual form
  program: MissionProgram; // IR form
}
```

**Response**

```ts
interface ValidationResult {
  missionId: string;
  passed: boolean;
  message: string;       // student-facing
  testsPassed: number;
  totalTests: number;
  nextMissionUnlocked: boolean;
  failures?: string[];   // descriptions of failed checks
}
```

---

## 3. ILMU Mentor — `MentorAdapter`

Progressive, Socratic tutoring. The response must not reveal the answer
immediately (`isAnswerRevealed: false` in early hint levels).

**Request (`sendMessage`)**

```ts
interface MentorRequest {
  studentId: string;
  gameId: string;
  missionId: string;
  programmingConcept: "variables" | "operators" | "conditions" | "loops" | "functions";
  currentCode: string;
  attemptCount: number;
  hintsRequested: number;
  studentQuestion: string;
}
```

**Response**

```ts
interface MentorResponse {
  message: string;
  hintLevel: number;       // 1–3, progressively more specific
  isAnswerRevealed: boolean;
}
```

`requestHint` uses the same request shape without `studentQuestion`.

---

## 4. Progress service

Fully client-side today (`src/lib/progress-store.tsx`, persisted to
localStorage under `ilmuplay.progress.v1`). When a backend student account
system arrives, the same actions (`completeMission`, `recordAttempt`,
`recordHintUsed`, `unlockMission`) can be re-wired to an API.

XP and achievements are **derived deterministically** from mission
completion state — duplicate completion awards no XP, and mission unlocking
happens only through a passing validation result.
