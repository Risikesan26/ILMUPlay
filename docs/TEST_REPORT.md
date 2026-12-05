# TEST_REPORT.md — Executed tests, results, and limitations

Last full run: 2026-12-01 (post final stability & mobile-readiness pass,
commits ba7091a…6e25485). All commands below were executed on this
machine; results are reported exactly as observed.

## Automated test suite (Vitest)

**126/126 passing** — `npm test`

| Suite | File | Tests | Covers |
|---|---|---|---|
| Core engine | `tests/engine.test.ts` | 12 | Movement & clamping, coin scoring, misses, collision cooldown, shield block/expiry, wave spawn, boost, game over, difficulty ramp, pause freeze |
| Runtime sandbox | `tests/runtime.test.ts` | 20 | Lexer, parser, interpreter (arithmetic, conditionals, equivalent solutions, host objects, friendly errors, **infinite-loop guards**, recursion guard, commands) |
| Validation | `tests/validation.test.ts` | 20 | Every mission: faulty fails / reference passes; alternative solutions; syntax/missing-function/**infinite-loop** categories; live-engine hook integration |
| Storage | `tests/storage.test.ts` | 8 | Persistence, attempts/hints, reset, schema versioning, corrupted JSON, migration, best score |
| Integrations | `tests/integrations.test.ts` | 12 | Facade API, events (incl. `bugDiscovered`), mission completion, syntax resilience, Blockly AST path, mission context, pause/resume, destroy, mock hints |
| **QA regression** | `tests/qaRegression.test.ts` | 27 | **Every confirmed QA defect** — see QA_FIX_REPORT.md for the defect-by-defect mapping |
| **Sprite lifecycle** | `tests/spriteLifecycle.test.ts` | 8 | P0 setTexture-on-destroyed-sprite crash: collect/miss/restart-mid-animation/shutdown/stress in a real Phaser game (jsdom + canvas stub) |
| **Stale validation API** | `tests/staleValidation.test.ts` | 8 | Failed apply invalidates the draft for all five missions; no-arg + explicit validation; completion blocking; gameplay recovery separation |
| **AST restoration** | `tests/astRestoration.test.ts` | 6 | AST-only records restore in new engine+store: non-null, drives gameplay, validates, persists to later missions and Free Flight, round-trip, text path |
| **Mission 4 discovery** | `tests/m4Discovery.test.ts` | 5 | Wrong wave count fires m4 bugDiscovered once per run; corrected programs never; restart re-checks |

## Static checks

- TypeScript: `npx tsc --noEmit` — **clean** (strict mode).
- Lint: `npm run lint` (oxlint) — **0 errors, 0 warnings** (one configured
  suppression for the AST's spec-required `then` property).
- Security: `npm audit` — **0 vulnerabilities** (dev + prod).
- Production build: `npm run build` — **succeeds**.
- Capacitor sync: `npx cap sync ios` — **succeeds** (assets current).

## Responsive viewport verification (browser, all pass)

Canvas == frame, 16:9, zero horizontal overflow at 375×667, 390×844,
393×852, 430×932, 667×375, 844×390, 852×393, 932×430, 768×1024, 1280×720;
rotation without reload re-lays out (354×199 ↔ 396×223). Full table in
QA_FIX_REPORT.md; screenshots v01–v04 in gui-test-screenshots/.

## iOS build

`xcodebuild -project App.xcodeproj -scheme App -destination 'generic/platform=iOS
Simulator' build CODE_SIGNING_ALLOWED=NO` — **BUILD SUCCEEDED** (Xcode 27.1).

## Browser GUI verification (in-app browser)

Evidence in `gui-test-screenshots/` (t01–t10, q01–q02, v01–v04).

| Test point | Result |
|---|---|
| **Zero uncaught Phaser exceptions** across sustained play (20 rounds), restarts, debug round-trips, library navigation | PASS |
| Sprite-map integrity after sustained play (no destroyed sprite in live map, no retirement debris) | PASS |
| Full learning cycle on the fixed build: m1 → complete → m2 → complete, progression persisted | PASS (`v04`) |
| All 10 viewports + rotation without reload | PASS (table above) |

| Test point | Result |
|---|---|
| Splash → library → intro → console | PASS |
| Buggy game + bug toast | PASS |
| **Infinite-loop program in live game: no crash, safe pause, friendly message** | PASS (QA-fix run) |
| **Stale-code validation: broken syntax → validation stops, mission NOT completed** | PASS (QA-fix run) |
| **Versioned progress: m1 saved with text AND AST** | PASS (QA-fix run) |
| **Mission progression: m2 runs with m1's student program still scoring** | PASS (QA-fix run) |
| Mission complete screen + unlock | PASS (`q01_mission_complete.png`) |
| Pause overlay + resume | PASS (`q02_pause_overlay.png`) |
| Progress persists across reload | PASS (original run `t10`) |

## Known limitations (honest statements)

1. **In-app browser RAF throttling:** between automation calls the embedded
   browser's window loses OS focus; the app correctly auto-pauses (required
   behaviour), which limits held-input GUI automation. Held D-pad/keyboard
   behaviour is covered by engine tests (`engine.test.ts` movement cases) and
   needs a human/device confirmation.
2. **Editor automation friction:** the automation tooling's `type` command
   appends rather than replaces; editor tests required caret-by-caret
   navigation. All editor flows are proven by the automated suites; a full
   manual pass on missions 2–5 in the GUI remains recommended.
3. **Phantom-movement risk on IAB:** each automation evaluate/press can blur
   the window — mitigated in-app by the new `resetInput` on blur, but this
   also means the browser smoke test cannot hold a direction key across
   steps.

## Tests requiring a physical iPhone (outstanding)

- Landscape and portrait layouts on real devices.
- Real multitouch (D-pad + A/B simultaneously).
- Safe-area insets and home indicator.
- On-screen keyboard behaviour with the debug editor (new 240px editor +
  scrolling need device verification).
- WebAudio unlock on first touch; background audio silence.
- Backgrounding/return (pause overlay).
- 60 FPS performance.
- Full code-edit-and-validate cycle on-device for all five missions.
- Xcode signing + install (needs Dakshina's Apple ID involvement).

## Claims policy

- Every pass/fail above reflects an actually executed command on this machine.
- No tests were weakened, deleted, or had expectations altered to raise the
  pass rate; the 72 pre-existing tests pass unmodified alongside 27 new ones.
