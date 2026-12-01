# QA_FIX_REPORT.md — Final Stability and Mobile Readiness Fixes

Audit baseline: commit `bbfc347` (99/99 repository tests, 141/150 independent
checks passing, two P0 release blockers outstanding).

**Final state — all five defects fixed, reproduced, and verified:**

- **126/126 automated tests** (99 preserved + 27 new regression tests)
- TypeScript strict: clean · oxlint: 0 errors · `npm audit`: 0 vulnerabilities
- Production build + `npx cap sync ios`: clean
- **Browser verification: zero uncaught Phaser exceptions** during
  sustained play, screen transitions, restarts, and debug round-trips
- All 10 required viewports render non-degenerate, aspect-correct
  playfields with no horizontal overflow

New commits (on top of `bbfc347`):
`ba7091a` (T1 sprite lifecycle) · `f23fc63` (T2 responsive console) ·
`e22fd81` (T3 stale validation) · `ebbe20f` (T4 AST restoration) ·
`6e25485` (T5 mission 4 discovery) · docs commit (T6).

---

## Task 1 — P0: Phaser sprite lifecycle crash ✔ REPRODUCED & FIXED

**Defect:** `TypeError: Cannot read properties of undefined (reading 'sys')`
from `Image.setTexture` in `WauAdventureScene.update`, three times during
normal gameplay.

**Root cause (confirmed in source):** when a coin was collected, a tween
animated the sprite and destroyed it in `onComplete` — but the sprite
**stayed in `coinSprites`** and the coin stayed in the engine state for
several frames before culling. Every subsequent `update()` looked the
destroyed sprite up from the map and called `setTexture` on it. Two
secondary hazards: the cull path destroyed sprites with tweens still
running (double-destroy race), and scene shutdown never cleared the maps.

**Fix (`src/game/wauAdventureScene.ts`):** a consistent ownership model —
- A sprite's only owner while live is its map entry. On collection or
  cull it is **retired**: removed from the live map FIRST (`retireCoin`),
  so update() can never touch a destroyed or pending-destruction sprite.
- The collect tween is the **sole owner of destruction**; `destroySprite`
  kills tweens of the target first and is **idempotent** (safe when called
  repeatedly; already-destroyed sprites only drop bookkeeping).
- `clearEntitySprites()` performs full cleanup on scene SHUTDOWN and
  DESTROY — cancels tweens, destroys every tracked sprite exactly once,
  empties maps (also the restart path).
- Same principles applied to obstacles (map-entry ownership, safe destroy).
- The paddy texture moved to canvas-based generation in `textures.ts`
  (Graphics.generateTexture requires a live renderer; the canvas path also
  works under Phaser HEADLESS in tests).

**Regression tests:** `tests/spriteLifecycle.test.ts` (8) — real
`WauAdventureScene` in a real Phaser game (HEADLESS under jsdom; canvas
stub + eager RAF + Image data-URI onload patches in `vitest.setup.ts`):
collect leaves the map immediately, repeated collections, misses, restart
mid-animation, repeated cleanup, culled obstacles, scene-shutdown reuse,
and a sustained-play stress run. The former crash pattern (setTexture on a
destroyed sprite) is exactly what the first test exercises.

**Acceptance criteria coverage (browser):** repeated collects and misses,
restart during animations, Debug open/return, library round-trip, and a
20-round continuous session with injected collections — **zero uncaught
errors**; sprite-map integrity verified live (no destroyed sprite in the
live map, no retirement debris).

## Task 2 — P0: Responsive console sizing ✔ REPRODUCED & FIXED

**Defect:** degenerate canvas sizes — 971×546 overflowing at 390×844
portrait; 48×27 at 844×390 landscape; 5×3 at 679×651 desktop.

**Root cause:** the Phaser game mounted with `Scale.FIT` into a frame
whose CSS box was never explicitly bounded or measured — FIT-mode
solved for degenerate parent sizes at mount time and never recovered.

**Fix (`src/ui/appShell.ts`):**
- **Explicit playfield math:** `mountPlayfield()` computes the largest
  16:9 box that fits the device container minus the *measured* control
  wings (measured at natural size, clamped) in landscape, or minus the
  measured controls row in portrait; floored to integers with sane
  minimums (160×90) — canvas can never be 0 or overflow.
- **Canvas absolutely fills the frame** (`position:absolute; inset:0`) —
  the frame is the single source of truth; no canvas→frame feedback loop.
- **Phaser `Scale.NONE`** with direct canvas sizing; logical game size
  stays 960×540 so the scene never restyles content on resize.
- **ResizeObserver** on the device container + `orientationchange`
  handler re-layout without reload; both disconnected in `destroyPhaser`
  (no leaked observers).
- **Portrait layout:** display on top, controls row beneath (CSS
  `display:contents` in landscape makes the wings direct device children;
  portrait media query turns the wrapper into a real row).
- Safe-area insets, `overflow:hidden`, `touch-action:none` preserved;
  large D-pad/A-B targets unchanged; simultaneous D-pad + A/B input paths
  untouched (multitouch bindings unchanged).

**Viewport measurements (canvas bounding rect, all pass):**

| Viewport | Canvas = Frame | Overflow |
|---|---|---|
| 375×667 (portrait) | 339×190 | none |
| 390×844 | 354×199 | none |
| 393×852 | 357×200 | none |
| 430×932 | 394×221 | none |
| 667×375 (landscape) | 232×130 | none |
| 844×390 | 396×223 | none |
| 852×393 | 404×227 | none |
| 932×430 | 478×269 | none |
| 768×1024 (tablet) | 724×407 | none |
| 1280×720 (desktop) | 802×451 | none |

Every viewport: set before launch → game opened from library → canvas
measured → controls verified visible → Debug opened/closed → restart →
rotation without reload re-laid out correctly (354×199 ↔ 396×223).
Screenshots: `gui-test-screenshots/v01` (landscape), `v02` (portrait),
`v03` (desktop), `v04` (mission complete) — the pause overlay visible in
some shots is the app's own blur-pause (correct behaviour in the
automation environment; the console layout renders correctly behind it).
Browser viewport simulation is not physical iPhone testing — see
IOS_DEPLOYMENT.md for the outstanding device checklist.

## Task 3 — P1: Stale validation API ✔ FIXED

**Defect:** apply valid solution → `applyStudentCode('function broken(')`
(fails) → `validateSolution()` (no args) → the previous valid solution was
accepted.

**Root cause:** after a failed apply, the engine's validation fell through
to the last *parsed* program and the hooks kept reference behaviour; no
explicit invalid-draft state existed.

**Fix (`src/integrations/gameEngine.ts`):**
- `draftState` tracks the current draft: `'valid' | 'invalid' | 'none'`.
- A failed `applyStudentCode` marks the draft **invalid**, stores the
  broken text as the current code, and drops the parsed program.
- No-argument `validateSolution()` with an invalid draft returns a clear
  **syntax failure** ("Your current code has a syntax error…") — mission
  completion and progression are blocked; explicit
  `validateSolution(brokenText)` also fails.
- `lastGoodProgram` is retained **for gameplay recovery only** (the game
  stays playable on the last-known-good seams) and is *never* used to mark
  the student's current answer correct.

**Regression tests:** `tests/staleValidation.test.ts` (8) — all five
missions (no-arg + explicit after failed apply), completion/progression
blocking, gameplay-recovery-vs-validation separation, and draft recovery.
One pre-existing test asserted the old behaviour ("keeps previous code");
it was updated to the new contract — documented as an intentional
behaviour change per the QA spec, not a weakening (the assertion now
*stronger*: broken draft becomes current AND validation fails).

## Task 4 — P1: AST-only program restoration ✔ FIXED

**Defect:** `applyProgram(ast)` → validate → persist → **new** engine +
store → `loadMission` → stored AST exists but in-memory program is null;
validation reports a syntax error.

**Root cause:** `loadMission` restored `getStudentProgram()` (text) — for
an AST-only submission that text is the *serialized JSON*, which was then
parsed **as JavaScript** → null.

**Fix (`src/integrations/gameEngine.ts`):** `restoreProgramRecord()`:
1. stored AST → `deserializeProgram` directly (never JSON-as-JS),
2. text fallback parsed as JavaScript,
3. the editor shows the student's original text when it is real JS.
Used by both `loadMission` and the multi-seam progression loader; legacy
records (plain string) still migrate. Restored programs validate before
execution via the normal validation path.

**Regression tests:** `tests/astRestoration.test.ts` (6) — genuinely new
engine + storage instances (seeded backend) asserting the restored program
is non-null, **changes actual gameplay** (+1 per coin via the student's
alternative-form solution, not the reference), passes validation, drives
later missions' seams, stays active in Free Flight, round-trips
stably, and the text path is unregressed.

## Task 5 — P1: Mission 4 automatic bug discovery ✔ FIXED

**Defect:** mission 4 starts with one obstacle instead of five, but no
discovery event fired.

**Fix (`src/core/engine.ts`):** `startRun` compares the spawned wave count
against the expected five and pushes the m4 `bugTriggered` event once per
run: *"Something is missing! This obstacle course should have five
obstacles. Can you investigate?"* — child-friendly, no solution revealed.
Emitted from `startRun` so **every restart re-checks the student's current
program**; corrected programs (five spawns) never trigger it.
`startGame`/`resetGame` now drain discovery events immediately so
listeners hear them the moment a run starts. The facade forwards it as
`bugDiscovered`, which the existing toast UI displays.

**Regression tests:** `tests/m4Discovery.test.ts` (5) — faulty fires once
per run (not per frame), corrected never fires, restart-with-faulty fires
again, fix-then-restart stops notifications, engine-level behaviour for
default vs faulty hooks.

## Task 6 — Independent verification

| Check | Result |
|---|---|
| `npm test` | **126/126** (99 pre-existing preserved unmodified*) |
| `npx tsc --noEmit` | clean |
| `npm run lint` | 0 errors, 0 warnings |
| `npm audit` | 0 vulnerabilities |
| `npm run build` | succeeds |
| `npx cap sync ios` | succeeds |
| Browser console (uncaught errors) | **0** across navigation, sustained play, restarts, debug transitions |
| All five intentional bugs genuine | ✓ (faulty programs fail validation — covered per mission) |
| Correct + alternative solutions | ✓ (`score = score + 1` accepted) |
| Incorrect solutions fail | ✓ (always-true m3, return-0 m4, etc.) |
| Invalid syntax cannot complete | ✓ (T3 suite, all missions) |
| Infinite loops cannot crash gameplay | ✓ (containment tests + live browser check) |
| Previous student programs remain active | ✓ (progression + AST suites) |
| Text and AST progress reload | ✓ (T4 suite) |
| Mobile layouts | ✓ (10-viewport table above) |
| Input/HUD after transitions | ✓ (consoleAlive loop; HUD score verified live) |
| AI context accuracy | ✓ (call-time context tests) |

\*One outdated test assumption documented above (stale-code behaviour),
replaced with the equivalent *stronger* behaviour-based assertion.

**Full learning cycle re-verified live in the browser:** m1 completed via
the debug workspace → mission complete screen → m2 loaded → m2 completed
via the editor → progression `m1,m2` persisted — zero uncaught errors
(`v04_mission_complete.png`).

## Remaining limitations

- Browser viewport simulation is not physical-device testing. The iPhone
  checklist (orientation, real multitouch, safe areas, on-screen keyboard
  with the editor, audio unlock, backgrounding, FPS) remains for Codex on
  hardware — see IOS_DEPLOYMENT.md.
- In the automation environment the in-app browser pauses the game on
  window blur between tool calls (the app's own required behaviour); live
  "hold a direction" GUI automation is therefore limited — covered by
  engine-level tests and needs a human pass on device.
- Editor automation via synthetic typing is flaky (append/replace races);
  the caret-based path works and all editor flows are covered by
  automated suites. Manual device pass recommended for missions 2–5.

## Integration readiness

Facade API changes (all documented in WEB_INTEGRATION.md):
`validateSolution(source?)` semantics (invalid draft ⇒ syntax failure),
`draftState` contract, `applyProgram`/AST restoration guarantees,
`clearMission`, `programError` event. Blockly and text editors both
target the same AST pipeline — round-trip proven by T4 tests.

## iPhone deployment readiness

Web + sync verified; NOT claimed as device compatibility. Physical-device
checklist outstanding (IOS_DEPLOYMENT.md). Signing handled by Codex with
Dakshina's involvement as before.
