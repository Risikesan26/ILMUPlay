# Common Programming Mistakes

A field guide of frequent beginner bugs. Each entry lists the symptom (what the game does wrong) and the likely cause.

## 1. Misspelled variable or function name

- Symptom: `ReferenceError: scroe is not defined`, or a value that stays undefined.
- Cause: JavaScript names are case-sensitive and must match exactly.
- Fix: compare the spelling of the declaration with every place it is used.

## 2. `=` instead of `===` in a condition

- Symptom: an `if` block always runs (or a score is destroyed).
- Cause: `=` assigns a value; comparisons need `===`.
- Fix: read the condition out loud — "if score equals 100" must be `score === 100`.

## 3. Boundary off-by-one (`>` vs `>=`, `i < 5` vs `i <= 5`)

- Symptom: level-up never happens at exactly 100 points; a loop runs 6 times instead of 5.
- Fix: decide whether the boundary value should count, then choose the operator.

## 4. `&&` instead of `||` (or the reverse)

- Symptom: collision triggers everywhere, or a condition that should allow either of two things requires both.
- Fix: `&&` = AND (all true), `||` = OR (any one true).

## 5. Missing `return` in a function

- Symptom: the result of a calculation comes back `undefined`.
- Fix: add `return value;`.

## 6. Function never called

- Symptom: the code inside a function simply never runs; no error appears.
- Fix: search for the call — the function name followed by `(...)`.

## 7. String glued to a number

- Symptom: `"5" + 3` gives `"53"`; score shows weird combined text.
- Cause: one operand is a string; `+` then joins text.
- Fix: convert with `Number(...)` before math.

## 8. NaN in score or position

- Symptom: score shows NaN after collecting an item.
- Cause: adding to a variable that was never initialised (undefined + 1 is NaN).
- Fix: initialise variables (`let score = 0;`) at the start.

## 9. Infinite loop / frozen page

- Symptom: the browser tab freezes.
- Cause: loop condition never becomes false (missing counter update).
- Fix: check the loop's step part (`i++`) and condition.

## 10. Movement in wrong direction

- Symptom: pressing up moves the character down.
- Cause: screen y grows downwards; up is minus y.
- Fix: swap `+=` and `-=` for y.

## 11. Score updated but display not refreshed

- Symptom: the value is correct in the console but the screen shows the old number.
- Fix: re-render the HUD after changing state.

## 12. Event handler attached in a loop

- Symptom: one key press adds 10 points instead of 1.
- Fix: attach handlers once, outside the loop.

## 13. Wrong event name or key name

- Symptom: key handling does nothing.
- Cause: `"keyDown"` (wrong) vs `"keydown"` (right); `"left"` vs `"ArrowLeft"`.
- Fix: print the event or key with console.log to see the real name.

## 14. Extra semicolon after if

- Symptom: the if-block body always runs.
- Cause: `if (cond); { ... }` — the semicolon ends the if statement.
- Fix: remove the semicolon so the block belongs to the if.

## 15. Stale or missing update inside the game loop

- Symptom: the character moves once and stops, or collisions miss.
- Fix: movement and collision checks belong inside the loop that runs every frame.
