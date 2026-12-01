# ILMUplay Go

**Play. Debug. Learn. Repeat.**

ILMUplay Go is a handheld-console-style educational game for children aged 9–15.
Students fly a traditional Malaysian wau bulan kite, discover intentionally
introduced programming bugs, debug them in a code workspace, and immediately
experience the repaired gameplay.

Built for the YTL AI Labs ILMUcode: Jom Bina Hackathon.

## Architecture

The project separates platform-independent logic from rendering:

| Layer | Path | Responsibility |
|---|---|---|
| Core game logic | `src/core/` | Deterministic fixed-timestep engine. No Phaser, no DOM, no iOS APIs. |
| Sandbox runtime | `src/runtime/` | Lexer → parser → JSON AST → bounded interpreter for student code. |
| Missions | `src/missions/` | Declarative mission definitions (bug, programs, hints, scenarios). |
| Validation | `src/validation/` | Behaviour-based mission validator + regression suite. |
| Storage | `src/storage/` | Versioned anonymous local progress (localStorage, pluggable backend). |
| Integrations | `src/integrations/` | `ILMUplayGameEngine` facade, typed events, AI tutor mission context, mock hints. |
| Rendering | `src/game/` | Phaser scene, procedural pixel-art textures, WebAudio SFX. |
| UI | `src/ui/` | Standalone app shell: splash, library, console, debug workspace. |

**Key principle:** the same `src/core` + `src/runtime` code drives the rendered
game, the headless validation runs, and the future Blockly workspace. Student
code genuinely controls gameplay through the interpreter — there is no
answer-string matching and no hidden "fixed" game.

### Security model for student code

- No `eval`, no `Function` constructors, no globals, `this`, DOM, or network.
- Whitelisted functions only (student-defined + approved game commands).
- Hard limits: 20k statements, 1k loop iterations, 64 call depth — accidental
  infinite loops raise a friendly `InfiniteLoopError`.

## Dependencies (pinned)

- `phaser` 3.90.0 — rendering
- `vite` 6.3.5 — build tooling
- `typescript` 5.8.3
- `vitest` 3.2.4 — testing
- `@capacitor/core` / `@capacitor/ios` / `@capacitor/cli` 9.0.0 — iOS packaging

## Development

```bash
npm install        # install pinned dependencies
npm run dev        # dev server at http://localhost:5173
npm test           # run the 72-test suite
npm run test:watch # watch mode
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build
```

## iOS build & sync

```bash
npm run cap:sync   # build web assets + sync into ios/
npx cap open ios   # open in Xcode (signing + device selection is manual)
```

The `ios/` project is already generated. See **IOS_DEPLOYMENT.md** for the
full Codex handover (signing, device pairing, install).

## Project layout

```
src/
  core/        engine.ts (game state + tick), programHooks.ts (student-code bridge)
  game/        wauAdventureScene.ts, textures.ts (procedural art), sound.ts (WebAudio)
  input/       (input handling lives in ui/appShell.ts multitouch bindings)
  missions/    missions.ts (5 missions, hints, validation scenarios)
  runtime/     ast.ts, lexer.ts, parser.ts, interpreter.ts
  validation/  validator.ts, scenarioArgs.ts, validatorTypes.ts
  integrations/ gameEngine.ts (facade), events.ts, mockHintProvider.ts
  storage/     progress.ts
  ui/          appShell.ts (all 7 screens)
tests/         engine, runtime, validation, storage, integrations suites
ios/           Capacitor iOS project (App.xcodeproj)
docs/          integration documentation
scripts/       generate-icons.py (original app icon)
```

## Games

- **Wau Adventure** — fully playable. Five debugging missions: variables,
  movement directions, conditions, loops, and functions.
- Coming soon (placeholders only): Congkak Logic, Gasing Battle,
  Galah Panjang Escape, Batu Seremban Challenge.

## Documentation

- `RISIKESAN_INTEGRATION.md` — **start here, Risikesan**: a copy-paste
  ILMUcode prompt that integrates the game into ILMU Studio, plus the
  technical reference
- `GAME_DESIGN.md` — mechanics, controls, missions, learning objectives
- `WEB_INTEGRATION.md` — full web platform / Blockly API + AST contract
- `AI_INTEGRATION.md` — for Kirthiggan (RAG tutor)
- `MISSION_AUTHORING.md` — for Kavinnesh (mission content)
- `IOS_DEPLOYMENT.md` — for Codex (device deployment)
- `TEST_REPORT.md` — executed tests and known limitations
- `HANDOVER.md` — status summary and next steps

## Team quick-start

- **Risikesan (web/ILMU Studio):** open `RISIKESAN_INTEGRATION.md`, copy the
  ILMUcode prompt block into a session inside your repo, replace the two
  `⟨...⟩` placeholders, and run it. It instructs the assistant to copy only
  the platform-independent layers, mount the engine, and wire Blockly to
  the shared AST.
- **Kirthiggan (AI tutor):** read `AI_INTEGRATION.md`, implement
  `HintProvider`, swap the mock in one line.
- **Kavinnesh (missions):** read `MISSION_AUTHORING.md`, add missions as
  data — `npm test` covers them automatically.
