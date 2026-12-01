# MISSION_AUTHORING.md — For Kavinnesh (game & mission content)

How to design new games and debugging missions **without touching the game
engine**. Missions are data; the engine reads them and wires one seam.

## The Mission shape

Missions live in `src/missions/missions.ts` as an array of `Mission`
objects. Each field:

```ts
{
  missionId: 'm1',                    // unique, stable id
  gameId: 'wau-adventure',
  title: 'The Missing Score',
  difficulty: 1,                      // 1..5, drives ordering
  programmingConcept: 'Variables and assignment',
  learningObjective: 'Understand how variables store information...',

  // student-facing copy
  bugDescription: 'The player collects coins, but the score does not increase.',
  expectedBehaviour: 'Collecting a coin adds 1 to the score...',
  observedBehaviour: 'You collected a coin, but the score stayed the same.',
  discoveryNotification: 'Something strange happened! ...',   // in-game toast

  // programs
  initialProgram: `...`,              // buggy code the student sees/edits
  referenceSolution: `...`,           // correct code — tests only, never shown
  seamFunction: 'onCoinCollected',    // engine hook this mission replaces

  // automated, behaviour-based tests
  validationScenarios: [ ... ],

  hints: [
    { level: 1, text: 'Conceptual hint...' },
    { level: 2, text: 'Debugging guidance...' },
    { level: 3, text: 'Guided correction...' },
  ],

  unlockCondition: { requiresMissionCompleted: 'm0' },  // omit for first
  completionExplanation: 'Shown on the success screen.',
  restartHint: 'Optional — shown when the fix only appears after restarting.',
}
```

## Available engine seams

A mission may take over exactly ONE of these functions. The student's
program must define a function with that name:

| Seam | Signature (student-visible) | Drives |
|---|---|---|
| `onCoinCollected` | `(score) → newScore` | coin scoring |
| `applyVerticalMove` | `(up, down, speed) → dy` | vertical movement |
| `shouldLoseLife` | `(isColliding, shielded) → boolean` | collision damage |
| `spawnWaveObstacles` | `() → calls spawnObstacle(i)` | opening wave |
| `canBlockDamage` | `(shieldActive) → boolean` | shield protection |

The interpreter adapts argument counts, so a 0-parameter
`onCoinCollected()` also runs (it just won't receive the score). Prefer the
documented signatures — they make the seam contract teachable.

**Rules of one bug at a time:** later missions' mechanics must stay at
reference behaviour while earlier missions are active. The engine does this
automatically — only the current mission's seam is student-controlled; every
other seam uses the built-in correct implementation. Your job is to ensure
each mission's *buggy program* contains exactly one primary defect.

## The student programming subset

`initialProgram` and student edits must stay inside this subset (the parser
rejects anything else with a child-friendly error):

- `function name(params) { ... }` — programs are built from functions only.
- `let x = ...;` declarations, assignments `= += -= *= /=`, `i++ / i--`.
- Arithmetic `+ - * / %`, comparisons `< > <= >=`, equality `== != === !==`,
  Boolean `&& || !`.
- `if / else`, `while`, bounded `for`.
- `return`.
- Approved commands (mission 4 uses `spawnObstacle(i)`).

Hard limits protect the app: ~20k statements, ~1k loop iterations, depth 64.

## Writing validation scenarios

Validation is **behavioural** — any code producing the expected result passes
(`score += 1` and `score = score + 1` are equivalent). Two scenario shapes:

**Pure call** (best for pure functions like `canBlockDamage`):

```ts
{
  name: 'active shield blocks damage',
  description: 'A hit with the shield on costs no lives.',
  input: { callFunction: 'canBlockDamage', args: [true] },
  expect: { returns: true },
}
```

**Engine run** (drives the real engine headlessly):

```ts
{
  name: 'one coin adds one point',
  input: {
    run: {
      moveKiteTo: { x: 480, y: 270 },
      placeCoins: [{ x: 490, y: 270 }],
      input: { right: true },   // held input during the run
      frames: 5,                // fixed timestep frames to execute
      startRun: false,          // true = spawn the opening wave
    },
  },
  expect: {
    scoreDelta: 1,              // score change
    livesDelta: -1,             // lives change
    obstacleCount: 5,           // wave size check (mission 4)
    kiteYDeltaSign: '-',        // direction checks (mission 2)
    events: ['coinCollected'],  // engine events that must fire
    notEvents: ['lifeLost'],    // events that must NOT fire
    obstaclesInBounds: true,    // wave obstacles inside the play area
    obstacleSpacing: 90,        // minimum left-edge gap between obstacles
    studentMustSpawn: true,     // reject programs that never call spawnObstacle
    lifeLostAfterShieldExpiry: true, // ordered: lifeLost AFTER shieldExpired
    phases: [                   // multi-phase runs (input changes mid-scenario)
      { input: { shield: true }, frames: 3 },
      { input: {}, frames: 250 },
    ],
  },
}
```

Tips for deterministic scenarios:
- Place the kite and entities at **fixed coordinates** — no randomness.
- Remember kite collision box ≈ 34px with a 5px forgiveness margin; put coins
  directly on the kite path and hold `right` to sweep through a coin trail.
- Include one "regression" scenario per mission asserting earlier mechanics
  still work (e.g. mission 5 checks coins still score).

## Checklist for a new mission

1. Pick ONE seam and ONE programming concept.
2. Write `initialProgram` containing exactly one clear, reproducible defect.
3. Write `referenceSolution` (used only by tests).
4. Write 3–5 validation scenarios: the fix works, the bug signature fails,
   boundary behaviour, plus a regression check.
5. Write three hints (conceptual → guidance → correction).
6. Set `unlockCondition` to the previous mission.
7. Add the mission to `MISSIONS` (ordered by difficulty).
8. Run `npm test` — your mission is automatically covered by the
   "faulty fails / reference passes" suite.

For a new *game* (e.g. Congkak Logic): add a core module under `src/core/`
following `engine.ts`'s pattern (pure state + tick + hooks), a scene under
`src/game/`, and missions referencing the new `gameId`. The engine facade
already supports multiple games via `loadGame(gameId)`.
