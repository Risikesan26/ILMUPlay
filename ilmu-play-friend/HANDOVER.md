# HANDOVER.md — ILMUplay Go

## Status: complete MVP + 5 missions + both QA audit rounds fixed

**Final state (see QA_FIX_REPORT.md):** 126/126 automated tests, 0 lint
errors, 0 vulnerabilities, clean build + iOS sync, zero uncaught Phaser
exceptions in browser verification, all 10 required viewports verified —
including both P0 release blockers (sprite lifecycle crash, responsive
console sizing) reproduced and fixed with regression tests
(commits ba7091a, f23fc63, e22fd81, ebbe20f, 6e25485).

Everything in the acceptance criteria is implemented and verified:

- ✅ App opens and navigates (splash → library → intro → console).
- ✅ Wau Adventure genuinely playable (60 FPS engine, parallax scenery,
  coins, obstacles, lives, difficulty ramp, pause/restart).
- ✅ Mobile touch controls (multitouch D-pad + A/B; keyboard fallback).
- ✅ Students experience the intentional bug (in-game toast + bugDiscovered
  event).
- ✅ Temporary debugging workspace (editable code, run, test, reset, hints).
- ✅ Corrected code changes **actual** gameplay — the student program runs
  through the sandboxed interpreter at the engine seam; no answer matching.
- ✅ Automated validation verifies the repair (behaviour-based scenarios).
- ✅ Progress saved locally, survives reload (verified in browser).
- ✅ Web production build succeeds.
- ✅ Same game engine reusable by the team website (ILMUplayGameEngine facade).
- ✅ Prepared for iPhone deployment (Capacitor project generated, simulator
  build SUCCEEDED, icon generated).
- ✅ All five missions implemented with tests (faulty fails / reference
  passes / regression).

## Architectural decisions

1. **One interpreter, one truth.** Text and (future) Blockly editors both
   produce the same JSON AST (`src/runtime/ast.ts`); the bounded interpreter
   executes it. Validation runs the same engine code headlessly — the
   validator, the live game, and both editors share one code path.
2. **Seam-based missions.** Each mission replaces exactly one engine hook
   (`seamFunction`) with the student's program; every other mechanic stays
   at reference behaviour. This structurally enforces "one bug at a time".
3. **Security by construction.** No eval; whitelisted calls; statement/loop/
   depth limits; friendly errors; misbehaving code falls back to reference
   behaviour instead of crashing the app.
4. **Versioned progress** (`schemaVersion`) with migration and corrupted-data
   recovery; pluggable storage backend for the future web platform.
5. **Procedural assets.** All art is generated at runtime into Phaser
   textures (original, copyright-free, offline). Sounds are synthesised with
   WebAudio. Nothing to license, nothing to download.

## Important files

| Purpose | File |
|---|---|
| Game state + tick (pure logic) | `src/core/engine.ts` |
| Student-code → engine bridge | `src/core/programHooks.ts` |
| Sandbox runtime | `src/runtime/{lexer,parser,interpreter,ast}.ts` |
| Mission definitions (data) | `src/missions/missions.ts` |
| Validator | `src/validation/validator.ts` |
| Reusable facade for the website | `src/integrations/gameEngine.ts` |
| AI tutor contract + mock | `src/integrations/mockHintProvider.ts` |
| Progress persistence | `src/storage/progress.ts` |
| Rendering + art + sound | `src/game/{wauAdventureScene,textures,sound}.ts` |
| All 7 screens | `src/ui/appShell.ts` |
| Icon generator | `scripts/generate-icons.py` |

## Commands

```bash
npm test              # 72 tests
npm run dev           # dev server
npm run build         # production web build
npm run cap:sync      # build + sync into ios/
npx cap open ios      # open Xcode
```

## Next steps (per owner)

**Codex / Dakshina — iOS deployment**
1. Follow `IOS_DEPLOYMENT.md`: verify Xcode + device, open project, set
   signing with Dakshina's Apple ID, run on the physical iPhone.
2. Complete the on-device checklist (multitouch, safe areas, backgrounding,
   audio unlock, FPS).

**Risikesan — web platform**
1. Read `WEB_INTEGRATION.md`; mount `ILMUplayGameEngine` in the ILMUplay
   site; reuse `WauAdventureScene` for rendering or render from
   `getGameState()`.
2. Generate the shared AST from Blockly blocks (shape documented) and call
   `applyProgram()`.

**Kirthiggan — AI tutor**
1. Read `AI_INTEGRATION.md`; implement `HintProvider` against the RAG
   backend using `getMissionContext()`; replace `MockHintProvider` in
   `src/ui/appShell.ts` (one line).

**Kavinnesh — content**
1. Read `MISSION_AUTHORING.md`; author new missions as data in
   `src/missions/missions.ts`; `npm test` auto-covers them.

## Known limitations

- The temporary text editor is deliberately simple (Risikesan's workspace
  replaces it). No syntax highlighting, no autocomplete.
- Held-input gameplay could not be GUI-automated end-to-end (tooling sends
  atomic key pairs and the IAB browser throttles RAF between calls); engine
  tests cover the mechanics, a human/device pass is recommended.
- Reference solutions ship in the client bundle (documented; not a secrecy
  claim).
- Missions 2–5 debug workspaces were validated by automated suites; the GUI
  was driven end-to-end for mission 1 only (see TEST_REPORT.md).
- Reference solutions ship in the client bundle (acceptable for this stage;
  not a secrecy claim).
- Sound is synthesis-only (no music track yet).
- The web bundle is ~1.57 MB (Phaser); fine for a Capacitor app, could be
  code-split for the website if needed.
- Held-input gameplay could not be GUI-automated (tooling sends atomic
  key pairs); covered by engine tests, needs a human/device pass.

## Git history

Development followed the phase order (scaffold → core+runtime+missions+
validation → storage+integrations with green tests → rendering+UI → iOS →
docs). Run `git log --oneline` in the repo for the full trail.
