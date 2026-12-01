# WEB_INTEGRATION.md — For Risikesan (ILMUplay web platform)

This document explains how to embed Wau Adventure inside the main ILMUplay
website and how to connect both the text editor and the Blockly workspace.

## The one class you need: `ILMUplayGameEngine`

`src/integrations/gameEngine.ts` exports a rendering-free facade. It owns the
game state, runs the sandboxed student code, validates solutions, and emits
typed events. It has **no** dependency on Phaser or the standalone iPhone UI.

```ts
import { ILMUplayGameEngine } from './src/integrations/gameEngine';
import { ProgressStore } from './src/storage/progress';

const engine = new ILMUplayGameEngine({
  progressStore: new ProgressStore(), // optional; omit for headless use
});
```

## Full API

| Method | Purpose |
|---|---|
| `loadGame(gameId)` | Returns true for `'wau-adventure'`. |
| `listMissions()` | Ordered mission metadata. |
| `loadMission(missionId)` | Loads mission + restores the student's saved program. Returns false if locked. |
| `startGame()` / `pauseGame()` / `resumeGame()` / `resetGame()` | Lifecycle control. |
| `step()` | Advances one 1/60s frame — call from your render loop. |
| `setInput(partialInput)` | Merge input state `{up, down, left, right, shield, boost}`. |
| `applyStudentCode(code)` | Text-editor path. Parses to AST, applies to engine. Returns `{ok, error?}`. |
| `applyProgram(program)` | **Blockly path.** Accepts an AST object or its JSON string. |
| `getStudentCode()` / `getStudentProgram()` | Current text / AST. |
| `validateSolution()` | Runs scenarios headlessly; returns a `ValidationResult`. |
| `getGameState()` / `getGameSnapshot()` | Live state / JSON-safe clone. |
| `getMissionContext()` | AI tutor payload (see AI_INTEGRATION.md). |
| `getProgress()` | ProgressStore access. |
| `destroyGame()` | Removes listeners, resets state. |
| `on(type, listener)` | Typed event subscription; returns unsubscribe. |

## Events

```ts
engine.on('scoreChanged', ({ score, delta }) => { ... });
```

`gameStarted`, `gamePaused`, `gameResumed`, `gameOver`, `bugDiscovered`,
`codeUpdated`, `validationCompleted`, `missionCompleted`, `scoreChanged`,
`lifeLost`.

`validationCompleted` carries the full result:
`{ missionId, passed, passedTests, totalTests, expectedBehaviour,
actualBehaviour, errorCategory, feedback, scenarioResults }`.

## Connecting the Blockly workspace

Both editors target the **same** JSON-compatible AST (`src/runtime/ast.ts`),
so there is one shared program representation and one interpreter. Blockly
blocks should generate this shape:

```json
{
  "kind": "Program",
  "functions": [{
    "kind": "FunctionDef",
    "name": "onCoinCollected",
    "params": ["score"],
    "body": [
      { "kind": "Assign", "target": { "kind": "Ident", "name": "score" },
        "op": "+=", "value": { "kind": "Num", "value": 1 } },
      { "kind": "Return", "value": { "kind": "Ident", "name": "score" } }
    ]
  }]
}
```

Statement kinds: `VarDecl`, `Assign` (targets: `Ident` or `Member`),
`If`, `While`, `For`, `Return`, `ExprStmt`.
Expression kinds: `Num`, `Str`, `Bool`, `Ident`, `Member`, `Binary`
(`+ - * / % < > <= >= == != === !== && ||`), `Unary` (`! -`), `Call`.

Pass it with:

```ts
engine.applyProgram(blocklyProgramAst);        // object form
engine.applyProgram(JSON.stringify(ast));      // or serialized
```

The engine then runs it through the same interpreter the live game uses —
block-based and text-based students get identical gameplay.

## Rendering the game yourself

The engine is headless. Either:

1. Reuse `src/game/wauAdventureScene.ts` inside your own Phaser `Game`
   (it takes `(engine, appShell)` — pass a shim implementing
   `onGameOver`/`onEnginePaused`), or
2. Read `engine.getGameState()` each frame and render with your own stack.

## Minimal embedding example

```ts
const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore() });

engine.on('bugDiscovered', ({ reason }) => showBugToast(reason));
engine.on('missionCompleted', ({ missionId }) => celebrate(missionId));

engine.loadMission('m1');       // buggy program active
engine.startGame();

// your loop:
function frame() {
  engine.setInput(readKeyboardState());
  engine.step();
  renderFromState(engine.getGameState());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// student submits code from your editor:
const apply = engine.applyStudentCode(editorText);
if (!apply.ok) showError(apply.error);

const result = engine.validateSolution();
if (result?.passed) unlockNextMission();
```

## Notes

- Progress persistence is pluggable (`StorageBackend`), so the web platform
  can swap localStorage for a server API later without touching the engine.
- Validation **never** consults the AI tutor; it is deterministic.
- The reference solutions ship client-side (readable in the bundle by a
  determined user) — acceptable for this educational stage, not a secrecy
  claim.
