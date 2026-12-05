# RISIKESAN_INTEGRATION.md — Mounting ILMUplay Go inside ILMU Studio

Dakshina → Risikesan handover. This guide has two parts:

1. **A ready-to-use ILMUcode prompt** — paste it into your ILMUcode session and it will do the integration work for you (it contains everything the assistant needs to know about the game engine).
2. **Technical reference** — the underlying facts, so you can verify or hand-adjust anything the assistant produces.

---

## Part 1 — The ILMUcode prompt for you

Copy everything in the box below into a new ILMUcode session, opened in your
ILMU Studio repository. Replace the two `⟨...⟩` placeholders first.

```
Act as my senior web application engineer and integration specialist.

I am integrating "ILMUplay Go" — a Phaser-based educational debugging game
built by my teammate — into my web application, ILMU Studio. ILMU Studio
is ⟨describe your stack in one line, e.g. "a React + TypeScript + Vite app
with a Blockly-based coding workspace"⟩.

The game repository is ⟨paste the git clone URL or local path, e.g.
https://github.com/dnarrayana08/ilmu-play⟩. Its reusable core is the
ILMUplayGameEngine class in src/integrations/gameEngine.ts. Do NOT copy the
whole app — only the platform-independent layers.

Please do the following, writing real code (not instructions):

1. Add the game to my project as a local dependency or vendored module:
   copy ONLY these folders from the game repo into my app:
     src/core/          (pure game logic, no Phaser)
     src/runtime/       (lexer, parser, AST, sandboxed interpreter)
     src/missions/      (mission definitions as data)
     src/validation/    (behaviour-based mission validator)
     src/integrations/  (gameEngine.ts facade, events, mockHintProvider)
     src/storage/       (progress store — swap the backend if I have a server)
   Leave behind src/ui/appShell.ts, src/main.ts, index.html and
   capacitor config — those belong to the standalone iPhone app.

2. Create a GameMount React component (or framework equivalent) that:
   - instantiates ILMUplayGameEngine with my own ProgressStore backend,
   - loads a mission, starts the game, and calls engine.step() at 60 FPS
     from a requestAnimationFrame loop,
   - renders the game. The game repo ships a Phaser scene
     (src/game/wauAdventureScene.ts) plus procedural texture generation
     (src/game/textures.ts) and WebAudio sound (src/game/sound.ts) — copy
     those three files too if I want the ready-made visuals; otherwise
     render from engine.getGameState() myself,
   - wires on-screen or keyboard input to engine.setInput()
     (shape: {up, down, left, right, shield, boost}),
   - listens to engine events: 'bugDiscovered' (show a toast),
     'missionCompleted' (show success UI), 'validationCompleted' (render
     the ValidationResult), 'gameOver', 'scoreChanged', 'lifeLost'.

3. Connect my Blockly workspace to the game. Both the text editor and
   Blockly must produce the SAME JSON AST — never two code paths. The AST
   shape (src/runtime/ast.ts):
     Program  { kind: "Program", functions: FunctionDef[] }
     FunctionDef { kind, name, params: string[], body: Statement[] }
     Statements: VarDecl, Assign (target: Ident | Member, op: = += -= *= /=),
       If {test, then, else}, While, For {init, test, update, body},
       Return, ExprStmt
     Expressions: Num, Str, Bool, Ident, Member {object, property},
       Binary (ops: + - * / % < > <= >= == != === !== && ||),
       Unary (! or -), Call {callee, args}
   Generate this from my Blockly blocks and pass it to
   engine.applyProgram(astObject) — or JSON.stringify it first, both work.
   For students typing code instead, use
   engine.applyStudentCode(text), which parses to the same AST.

4. Build the debug-workspace UI on top of the engine:
   - show mission title, observed vs expected behaviour (getMissionContext()),
   - an editor (text and/or Blockly) over getStudentCode(),
   - Run Code → engine.applyStudentCode(...) and show the error if !ok,
   - Test Solution → engine.validateSolution() and render the result's
     scenarioResults, feedback, and errorCategory,
   - Reset Code → restore the mission's initialProgram,
   - hint buttons via the HintProvider interface
     (src/integrations/mockHintProvider.ts is a clearly-labelled mock;
     Kirthiggan's RAG tutor will replace it later by implementing the
     same interface).

5. Add mission progression UI from engine.listMissions() and progress:
   completed/unlocked missions, best score, next mission. Locked missions
   make engine.loadMission() return false — use that to grey them out.

Rules you must respect:
- Validation must stay engine-side and deterministic; never ask an AI
  whether student code is correct.
- Student code runs ONLY through the game's sandboxed interpreter
  (src/runtime/interpreter.ts). Never eval it, never use Function
  constructors, never give it access to my app's globals, DOM, or network.
- Keep the game engine framework-agnostic: do not import React (or my
  framework) inside the copied game modules; keep coupling in my wrapper
  components.
- The interpreter hard-limits loops (20k statements / 1k iterations /
  depth 64) and throws friendly errors — surface those to students.

When finished, run my project's build and tests, fix any errors, and
summarise the files you created and how the event wiring works.
```

---

## Part 2 — Technical reference

### Why this is easy to integrate

The game was built boundary-first: everything gameplay-critical is
platform-independent TypeScript with zero Phaser/DOM/iOS imports. The
standalone iPhone app is just one *consumer* of the engine; ILMU Studio
becomes another.

| Copy into ILMU Studio | Contains | Depends on |
|---|---|---|
| `src/core/` | game state, fixed-timestep tick, student-code hooks | nothing |
| `src/runtime/` | lexer → parser → AST → bounded interpreter | nothing |
| `src/missions/` | 5 missions as data (buggy program, hints, scenarios) | runtime types |
| `src/validation/` | scenario runner + regression suite | core, missions |
| `src/integrations/` | `ILMUplayGameEngine` facade, typed events, mock hints | all above |
| `src/storage/` | anonymous progress, pluggable backend | nothing |
| `src/game/` *(optional)* | Phaser scene + procedural art + sound | phaser |

### The engine facade in 30 seconds

```ts
const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore() });

engine.on('bugDiscovered', ({ reason }) => toast(reason));
engine.on('validationCompleted', (result) => render(result));
engine.on('missionCompleted', ({ missionId }) => unlockNext(missionId));

engine.loadMission('m1');          // buggy program active
engine.startGame();

// per animation frame:
engine.setInput(currentKeys);       // {up,down,left,right,shield,boost}
engine.step();                      // 1/60s simulation
render(engine.getGameState());

// student submits:
engine.applyStudentCode(text);              // text editor
engine.applyProgram(blocklyAst);            // Blockly — same AST!
const result = engine.validateSolution();   // deterministic pass/fail
```

### The one rule that matters most

**Both editors converge on one AST.** The text parser and your Blockly
generator must emit the identical JSON program shape, and the interpreter
executes it. That guarantees a block-based student and a text-based student
experience the *same* game with the *same* validation — and it means a new
mission authored once works in both editors automatically.

### Events reference

| Event | Payload | Use for |
|---|---|---|
| `gameStarted` / `gamePaused` / `gameResumed` | frame info | HUD state |
| `scoreChanged` | `{score, delta}` | score popups |
| `lifeLost` | `{lives}` | hearts UI, haptics |
| `gameOver` | `{finalScore}` | game-over screen |
| `bugDiscovered` | `{missionId, reason}` | the educational toast |
| `codeUpdated` | `{missionId, sourceLength}` | autosave |
| `validationCompleted` | full `ValidationResult` | test report UI |
| `missionCompleted` | `{missionId, completedAt}` | celebration + unlock |

### Storage swap

`ProgressStore` takes any `StorageBackend`
(`{getItem, setItem, removeItem}`). Pass your own adapter to persist to
your server when accounts exist — the engine never touches storage
directly.

### Where to look in the repo

- Full API + AST documentation: **WEB_INTEGRATION.md**
- Mission/Blockly seam examples: `tests/integrations.test.ts` (the
  "applyProgram accepts a pre-parsed program (Blockly path)" test shows a
  literal AST you can generate from blocks today)
- Mission authoring for new content: **MISSION_AUTHORING.md**
- AI tutor contract: **AI_INTEGRATION.md**

If anything in the engine blocks your design, tell me — the facade is ours
to evolve, and the tests (72 of them) will catch regressions.
