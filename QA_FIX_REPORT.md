# QA_FIX_REPORT.md — Defect Resolution Report

Audit baseline: commit `9340bee` (122/150 automated checks passing).
All fixes below are implemented, regression-tested, and committed on top of the
existing architecture — no rebuild, visual identity, mechanics, intentional
educational bugs, or Git history were altered.

**Final state: 99/99 automated tests passing, 0 lint errors, 0 dependency
vulnerabilities, production build + iOS sync clean.**

---

## Phase 1 — Critical security and runtime fixes

### 1.1 Development server security

| Item | Finding | Fix |
|---|---|---|
| Vite version | 6.3.5 had 2 critical + 1 high advisories (cross-origin script execution, `server.fs` bypass) | Upgraded to **6.4.6** (patched) |
| Vitest tooling | `@vitest/mocker`/`tinypool` advisories (dev-only, but flagged) | Upgraded to **4.1.12**; suite re-verified green |
| Server binding | `server.host: true` exposed dev server on all interfaces | Loopback `127.0.0.1` by default; opt-in LAN sharing via `VITE_HOST=true` |
| Audit | 4 vulnerabilities (2 critical) | **`npm audit`: 0 vulnerabilities** (prod and dev) |
| Lint | none existed | Added **oxlint** with `npm run lint` (0 errors, 1 justified suppression: the AST's spec-required `then` property trips a false-positive `no-thenable` rule) |

Files: `package.json`, `vite.config.ts`, `.oxlintrc.json`.

### 1.2 Student code execution safety

**Defect:** `while (true) { }` in a student function threw `InfiniteLoopError`
into the live game loop → frozen interface.

**Root cause:** `createProgramHooks` invoked the interpreter at engine seams
with no error boundary; the exception propagated up through `tick()` into the
render loop.

**Fix** (`src/core/programHooks.ts`):
- Every seam call wrapped in `safeCall()`: interpreter exceptions are caught
  and contained — **never propagate into the game loop**.
- First failure of each function fires the `onProgramError` callback → the
  facade **pauses gameplay safely** and emits a `programError` event.
- Failing seams fall back to **reference behaviour** (last working game state
  semantics preserved; the game stays valid, never frozen).
- **Circuit breaker:** after 3 failures of a function, execution stops
  retrying it every frame (no repeated 20k-statement burn per frame).
- Child-friendly messaging in the UI (`src/ui/appShell.ts`): loops get
  "Your code ran for too long without stopping — a loop never ends…";
  other errors show the interpreter's friendly message with retry guidance.
- **Same protection during validation:** `runScenario` in the validator wires
  the same containment, and a `programError` fails the scenario with the
  precise category (`infinite-loop`/`runtime`) — no silent reference-pass.

**Regression tests:** `tests/qaRegression.test.ts` — "student code crashes the
live game loop" (4 tests: while-true pause, unknown-variable containment,
circuit breaker, reference fallback).

### 1.3 Stale code validation

**Defect:** correct code → Run → replace with `function broken(` → Test
Solution → mission incorrectly completed using the previous program.

**Root cause:** `validateSolution()` preferred the last *parsed* AST
(`this.studentProgram`) over the current editor text, and a failed
`applyStudentCode` left the old AST in place.

**Fix** (`src/integrations/gameEngine.ts`, `src/ui/appShell.ts`):
- `applyStudentCode` on parse failure now **invalidates** the previous program
  and resets hooks — an earlier valid program can never be silently revalidated.
- `validateSolution(source?)` validates the **exact text passed in**; the AST
  cache is only used when it matches the identical source string.
- The UI's Test Solution applies the current editor contents first and stops
  on failure: "Fix the code first: …" — no completion, no unlock.

**Regression tests:** "stale code validation" (2 tests), verified live in the
browser (mission NOT completed, syntax error shown).

---

## Phase 2 — Educational validation accuracy

### Mission 1 — preserved

All existing scenarios kept passing (multiple coins, misses, alternative
implementations — covered by the original suite).

### Mission 2 — automatic bug discovery added

Engine `tick` now detects reversed vertical movement: pressing UP with
positive dy (or DOWN with negative dy) pushes a `bugTriggered` event for m2
with a friendly reason. Cleaned of false positives (>1px threshold so natural
drift never triggers). Boundaries and alternative solutions: covered by
existing scenarios + new regression test.

### Mission 3 — always-true rejected

**Defect:** `return true` unconditionally passed.

**Fix:** added direct-contract scenarios — `shouldLoseLife(false, false)` must
return false (kills always-true), `(true, false)` → true, `(true, true)` →
false (shielded respect, which Mission 5 relies on). Plus runtime scenarios:
shielded collision, simultaneous overlapping obstacles (exactly one life),
cooldown enforcement. `return false`-always fails via existing no-collision
damage scenario.

### Mission 4 — no-spawn rejected

**Defect:** `function spawnWaveObstacles() { return 0; }` passed because the
engine silently substituted the default 5-obstacle wave.

**Fix:**
- `programHooks.spawnWaveObstacles` no longer falls back to the reference wave
  when the student's code never calls `spawnObstacle` — it returns an **empty
  wave**, surfaced as "your code did not spawn any obstacles".
- New scenario expectations: `obstaclesInBounds`, `obstacleSpacing` (90px
  left-edge grid, matching the engine wave layout), `studentMustSpawn`.
- `makeExtraObstacle` spacing aligned with the engine's wave grid.
- `restartHint` field added to missions; m4 shows "press Restart after
  changing the loop to see five obstacles."

### Mission 5 — full shield lifecycle

**Defect:** expiry validated over 3 frames; shield lasts 150.

**Fix:** multi-phase scenario support (`phases: [{input, frames}, …]`):
activate shield → survive overlapping obstacle → release → run 250 frames
through expiry → second obstacle arrives post-expiry → damage occurs.
Ordered-event assertion (`lifeLostAfterShieldExpiry`) proves `lifeLost`
comes strictly after `shieldExpired`. Automatic bug discovery: damage while
`shieldActive && !shielded` fires the m5 `bugTriggered` toast.

### Mission progression

**Defect:** each mission only wired its own seam; earlier student solutions
were replaced by built-in behaviour in later missions.

**Fix:** `applyProgramInternal` now composes hooks from **all completed
missions' saved student programs** (each on its own seam) + the current
mission's program. Free Flight does the same via `clearMission`. Verified:
a student's `score += 3` m1 solution still drives scoring inside m2 and in
Free Flight. Text and block solutions share one interpreter — unchanged.

---

## Phase 3 — Gameplay reliability

| Defect | Root cause | Fix |
|---|---|---|
| Lives below 0 / multi-hit during invulnerability | cooldown only marked the obstacle, not gated damage | `invincibleFramesLeft > 0` gates ALL obstacle damage; `lives = max(0, lives-1)`; game-over emitted once (status guard) |
| Duplicate game-over events | no status re-check | `state.status !== 'gameover'` guard |
| Obstacle at x=5517 in a 960 world | spawn x scaled with `waveIndex * gap` where index came from `state.frame` | `makeObstacle` spawns at a fixed near-edge position (`width + obstacleWidth + 8`); `startRun` spreads the opening wave on the 90px grid |
| HUD/input loop stops after Debug | sync RAF loop self-terminated when leaving the console screen and never restarted | loop now runs while `consoleAlive` (console mounted); forwarding/HUD continue across transitions |
| Stuck controls | key/touch holds leaked across screens | `resetInput()` on: screen transitions, pause, debug open, touch-cancel, window blur, visibilitychange (backgrounding) |
| Bug Report doesn't pause | no pause call | `showInvestigate` pauses + resets input; "Keep Playing" resumes predictably |
| Free Flight keeps m5 context | no mission-clear path | `clearMission()` clears mission/context/feedback; repaired programs still drive mechanics |

Pause stops the simulation (`tick` guards on status) — the Phaser scene only
renders when the engine steps, so scenery/obstacles/timers all stop; verified
by the pause overlay screenshot (`q02_pause_overlay.png`).

---

## Phase 4 — Team integration fixes

### Risikesan — Blockly/text persistence
**Defect:** saved structured programs re-parsed as text after reopening.

**Fix:** versioned `ProgramRecord` (`{version:1, format:'text'|'ast', text, ast}`)
in `src/storage/progress.ts`. `completeMission` saves **both** the text and
the serialized AST; `getProgramRecord`/`getStudentProgram`/`getStudentAst`
restore either representation. Legacy plain-string saves migrate
transparently (test-verified). Text and AST validate identically.

### Transactional mission loading
**Defect:** locked `loadMission` returned false but had already mutated the
mission/program/context.

**Fix:** the unlock check runs **before** any mutation; a rejected load
changes nothing (mission, program, hooks, progress, AI context). Regression
test asserts context identity before/after a locked load.

### Kirthiggan — fresh AI context
**Fix:** `getMissionContext()` builds the payload at call time (live editor
contents via the UI passing `area.value` into hint requests); `loadMission`
and `clearMission` clear stale validation feedback; attempts read live from
progress. Mock provider remains clearly labelled.

### Kavinnesh — authoring docs
`MISSION_AUTHORING.md` updated: intentional bugs, one-seam rule, valid/invalid
solution scenarios, bug-discovery conditions, unlock/progression, regression
testing (`npm test` auto-covers new missions), restart hints.

---

## Phase 5 — UI/UX improvements

- Larger text (titles 22px, body 14px, buttons 17px), higher-contrast body
  colour; larger D-pad cells (58px) and A/B buttons (72px) touch targets.
- Coming Soon cards collapsed into a single compact strip; the playable game
  is now the clear primary action.
- Accessible semantics: library card is a real `role="button"` with
  `tabindex`, `aria-label`, and Enter/Space activation; textarea has an
  `aria-label`; sound button labelled.
- Keyboard navigation: Escape toggles pause from the console.
- Debug workspace scrolls (`overflow-y`) and the editor grew to 240px min
  height — usable with the iPhone keyboard visible.
- Accurate sound toggle: live Muted/Sound label refresh.
- Listener teardown: debug workspace unsubscribes `programError` on close;
  `startConsole` destroys the previous Phaser game and ends the old sync
  loop before mounting (no duplicate canvases/RAF loops/listeners).
- Mission complete screen unchanged (already well-rated in testing).

---

## Phase 6 — Regression testing

**`tests/qaRegression.test.ts` — 27 new tests**, one per confirmed defect:
student-code crash containment (4), stale validation (2), m3 always-true/false
+ simultaneous collisions + lives floor/game-over-once (4), m4 no-spawn +
no-default-fallback + correct spacing (3), m5 full lifecycle + buggy-shield
bug discovery (2), m2 reversed-movement discovery (2), transactional load +
progression persistence (2), obstacle spawn bounds (1), Free Flight (1),
AST/text round-trip + legacy migration + identical validation (3), fresh AI
context (2), invulnerability gating (1).

**Full suite: 99/99 passing** (72 original + 27 regression). No existing test
was weakened, removed, or had expectations changed.

**Executed:** `npm test` ✔ · `npx tsc --noEmit` ✔ · `npm run lint` ✔ (0
errors) · `npm run build` ✔ · `npm audit` ✔ (0 vulnerabilities) ·
`npx cap sync ios` ✔ · browser smoke re-test ✔ (below).

**Browser verification (in-app browser, screenshots in `gui-test-screenshots/`):**
- Infinite-loop program applied → live coin collection → **no crash, game
  paused safely** (`programError` path).
- Correct code → broken syntax → Test Solution → **actual syntax error shown,
  mission NOT completed, no unlock**.
- m1 completed via GUI → mission complete screen → **Next Mission loaded m2
  with the student's m1 program still scoring**.
- Progress saved as **versioned record with both text and AST**.
- Pause overlay renders correctly after blur (correct backgrounding
  behaviour).

**Environment-blocked items (honestly reported):**
- In-app browser RAF throttling between automation calls re-pauses the game
  after each step (the app's own blur-pause working correctly); held-input
  GUI automation is therefore limited — covered by engine-level tests
  instead. The m2 bug toast was engine-verified; a human pass on device
  remains recommended (see TEST_REPORT.md).

---

## Phase 7 — iPhone deployment readiness

- `npx cap sync ios` re-run after the fixed build; web assets current.
- Config unchanged (appId `com.ilmuplay.go`, all orientations, safe areas).
- Signing/device steps remain manual with Dakshina per original instructions
  (IOS_DEPLOYMENT.md updated with the verification checklist).
- **A successful web build does not prove iPhone compatibility** — physical
  device checks are documented as outstanding: orientation, real multitouch,
  safe areas, keyboard behaviour (new editor sizing needs on-device check),
  audio unlock, backgrounding, performance, code-edit-and-validate flow.

---

## Summary table

| # | Defect | Status |
|---|---|---|
| 1 | Dev server security | ✅ fixed (vite 6.4.6, loopback, lint, 0 vulns) |
| 2 | Student code crashes game loop | ✅ fixed + 4 regression tests |
| 3 | Stale code validation | ✅ fixed + 2 tests + browser-verified |
| 4 | m3 always-true passes | ✅ fixed + direct-contract scenarios |
| 5 | m4 return-0 passes | ✅ fixed + no-default-fallback + 3 tests |
| 6 | m5 3-frame expiry check | ✅ fixed + full 150-frame lifecycle + ordered events |
| 7 | m2 no auto discovery | ✅ fixed + engine event + 2 tests |
| 8 | Progression drops student programs | ✅ fixed + multi-seam composition + tests |
| 9 | Lives < 0, multi-hits, duplicate game-over | ✅ fixed + 4 tests |
| 10 | Obstacle x=5517 | ✅ fixed + spawn bounds test |
| 11 | HUD/input loop stops after Debug | ✅ fixed (consoleAlive loop) |
| 12 | Stuck controls | ✅ fixed (resetInput on 6 trigger points) |
| 13 | Bug Report doesn't pause | ✅ fixed + predictable resume |
| 14 | Free Flight keeps m5 context | ✅ fixed (clearMission) |
| 15 | AST persistence round-trip | ✅ fixed + versioned records + 3 tests |
| 16 | Non-transactional mission load | ✅ fixed + test |
| 17 | Stale AI context | ✅ fixed (call-time context + transition clearing) |
| 18 | UI/UX items | ✅ improved (text, targets, semantics, teardown, scroll) |

**Integration readiness:** engine facade API unchanged and extended
(`programError` event, `validateSolution(source)`, `clearMission`) —
WEB_INTEGRATION.md / AI_INTEGRATION.md updated.

**iPhone deployment readiness:** web + sync verified; physical-device
checklist outstanding (IOS_DEPLOYMENT.md).
