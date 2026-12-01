# TEST_REPORT.md — Executed tests, results, and limitations

## Automated test suite (Vitest)

Executed: `npm test` — **72/72 passing** (2026-12-01, this machine).

| Suite | File | Tests | Coverage |
|---|---|---|---|
| Core engine | `tests/engine.test.ts` | 12 | Movement & clamping, coin scoring, miss-no-score, collision cooldown (one hit = one life), shield blocking & expiry, wave spawn count, boost, game over, difficulty ramp, pause freeze |
| Runtime | `tests/runtime.test.ts` | 20 | Lexer tokens/positions, parser (functions, if/else, loops, comments, rejections), interpreter arithmetic, conditionals, equivalent solutions, host objects (`kite.y`), unknown vars, division by zero, unknown functions, **infinite while/for loop guards**, runaway recursion, command registration, parameters |
| Validation | `tests/validation.test.ts` | 13 | Every mission's **faulty program fails**; every **reference solution passes**; alternative equivalent solutions pass (`score = score + 1`); wrong magnitude fails; syntax error category; missing-function category; **infinite-loop category**; live-engine integration (buggy m1 → score flat + bugTriggered event; fixed m1 → score increments) |
| Storage | `tests/storage.test.ts` | 8 | Persistence across instances, attempts/hints, timestamps, reset, versioned schema, corrupted-JSON recovery, future-version migration, best-score monotonicity |
| Integrations | `tests/integrations.test.ts` | 19 | Facade API (load/lock missions, typed events incl. `bugDiscovered`, mission completion + progress save), syntax-error resilience, Blockly AST path, mission context payload, pause/resume, destroy, mock hint provider (3 levels × 5 missions) |

Type-checking: `npx tsc --noEmit` — clean.
Production build: `npm run build` — succeeds (1.57 MB bundle, 363 KB gzipped;
Phaser dominates, expected for a game engine).

## iOS build

Executed: `xcodebuild -project App.xcodeproj -scheme App -destination
'generic/platform=iOS Simulator' build CODE_SIGNING_ALLOWED=NO` —
**BUILD SUCCEEDED** (Xcode 27.1). Only cosmetic warnings about an unassigned
legacy `AppIcon-512@2x.png` shipped by Capacitor's template.

## Browser GUI test (black-box, via ILMUcode in-app browser)

All screenshots in `gui-test-screenshots/`.

| # | Test point | Result | Evidence |
|---|---|---|---|
| 1 | Splash → auto-advance to library | PASS | `t01/t02_library.png` — logo, Wau Adventure card, 4 Coming Soon cards |
| 2 | Library → intro screen | PASS | Play / How to Play / Back buttons present |
| 3 | Intro → virtual console | PASS | `t03_console.png` — D-pad, A/B buttons, Phaser canvas rendering parallax scenery, MISSION M1 + score chips |
| 4 | Debug → investigation modal | PASS | `t04_investigate.png` — bug report with observed/expected behaviour |
| 5 | Investigation → debug workspace | PASS | `t05_debug.png` — editable code with `score += 0`, hint buttons, run/test/reset |
| 6 | Wrong code fails validation | PASS | `t06_validation.png` — failing scenarios with child-friendly feedback |
| 7 | **Full cycle: edit → run → test → mission complete** | PASS | `t07/t08_success.png` — trophy, concept explanation, "Unlocked: The Confused Kite!", Replay/Next buttons |
| 8 | Replay repaired game | PASS (partial) | `t09_repaired_gameplay.png` — console re-renders; engine holds the repaired program |
| 9 | Mission progression | PASS | After m1, "Next Mission" loaded m2; library showed "Missions: 1/5" |
| 10 | Progress persistence across reload | PASS | `t10_after_reload.png` + localStorage read: `m1.completed: true`, student program saved |

### Known limitations of the browser run

- **Held-input verification:** the automation tooling sends keydown/keyup
  pairs atomically, so "hold UP for N frames" style input could not be
  exercised through the GUI (each press lands between engine frames). Keyboard
  and D-pad holding behaviour is instead covered by the automated engine
  tests (`tests/engine.test.ts` movement cases). A human tester should hold
  buttons on device.
- **In-app browser RAF throttling:** the embedded browser pauses
  requestAnimationFrame when its window loses OS focus between automation
  calls. The app correctly pauses on blur (a requirement), but this means
  frame counters froze between measurement steps. While the window held
  focus, the game ticked at ~60 FPS (frame 572 → measured deltas) and coin
  collection / bug toasts fired naturally. Not reproducible on a real device
  where the user is actively touching the screen.

## Tests requiring a physical iPhone

Recorded as outstanding (see IOS_DEPLOYMENT.md checklist):

- Real multitouch: D-pad + A/B simultaneously.
- Safe-area / home indicator rendering on notch devices.
- Backgrounding/return behaviour on real app switch.
- WebAudio unlock on first touch (iOS autoplay policy).
- 60 FPS performance on the target device.
- Xcode signing + install flow (needs Dakshina's Apple ID involvement).

## Honest statements

- All 72 automated tests and both builds (web + iOS simulator) were executed
  and passed as reported above.
- GUI test points 1–7, 9, 10 were executed in a real browser and visually
  verified from screenshots.
- Mission 2–5 debug workspaces were not driven end-to-end in the GUI (the
  editor automation proved the m1 loop; m2–m5 use identical machinery and are
  covered by their automated validation suites). Recommend a manual pass on
  device.
