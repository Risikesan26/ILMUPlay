# AI_INTEGRATION.md — For Kirthiggan (RAG AI tutor)

This document defines the mission context payload and the hint-provider
interface. The actual RAG backend is **not implemented in this phase**; a
clearly-labelled mock (`MockHintProvider`) ships for standalone testing.

## Mission context payload

`engine.getMissionContext()` returns everything the tutor needs — and
nothing it doesn't. No personal student information is included anywhere
(no names, contacts, health data, or identifiers; progress is anonymous).

```ts
type MissionContext = {
  currentGame: string;          // 'wau-adventure'
  currentMission: string;       // 'm1'..'m5'
  missionTitle: string;         // 'The Missing Score'
  programmingConcept: string;   // 'Variables and assignment'
  learningObjective: string;    // what the student should learn
  studentCode: string;          // the student's current program text
  expectedBehaviour: string;    // what the game should do
  observedBehaviour: string;    // what the bug looks like
  validationFailures: string[]; // failed scenario names + actual behaviour
  attempts: number;             // validation attempts so far
  lastValidation: ValidationResult | null;
};
```

`ValidationResult` fields the tutor may reference:
`missionId`, `passed`, `passedTests`, `totalTests`, `expectedBehaviour`,
`actualBehaviour`, `errorCategory` (`'syntax' | 'runtime' | 'infinite-loop' |
'missing-function' | 'wrong-behaviour'`), `feedback`, `scenarioResults`.

## Hint provider interface

Implement this and swap it in where the app constructs the mock:

```ts
type HintLevel = 1 | 2 | 3;

type HintRequest = {
  missionContext: MissionContext;
  level: HintLevel;
};

type HintResponse = {
  level: HintLevel;
  text: string;
  source: 'mock' | 'ai';
};

interface HintProvider {
  getHint(request: HintRequest): Promise<HintResponse>;
}
```

Semantic contract of the three levels:

1. **Conceptual** — the programming idea, no reference to the student's code.
2. **Debugging guidance** — points at the suspicious area of their code.
3. **Guided correction** — partial/near-complete fix with explanation.

## Wiring it up

The debug workspace currently does:

```ts
const provider = new MockHintProvider();          // src/integrations/mockHintProvider.ts
const hint = await provider.getHint({ missionContext, level: 2 });
```

Replace `MockHintProvider` with the RAG-backed provider implementing the same
interface. The workspace renders `hint.text` and records usage via
`progress.recordHint(gameId, missionId, level)`.

## Freshness guarantees (QA fix)

- `getMissionContext()` builds the payload **at call time** — hints always
  see the current mission, live editor contents, and latest validation.
- Mission transitions clear stale validation feedback automatically.
- `attempts` reads live from progress storage.

## Design rules the tutor must respect

- **Never judge correctness.** Validation is deterministic and engine-side
  (`src/validation/validator.ts`). The tutor explains and guides; the
  validator decides pass/fail. Do not let the tutor override validation.
- **Don't leak the reference solution at level 1–2.** Mission files bundle a
  `referenceSolution` (used by internal tests); hint copy for levels 1–2
  should be authored conceptually.
- Hints should reference the student's own code (available in
  `missionContext.studentCode`) rather than generic answers.

## Mock provider contents

`MockHintProvider` (temporary, clearly labelled in-app as "MOCK TUTOR")
returns the per-mission, per-level `hints` from `src/missions/missions.ts`.
It performs no inference and calls no API.
