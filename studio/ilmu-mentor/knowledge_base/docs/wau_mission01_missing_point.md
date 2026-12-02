# Wau Adventure Mission 1 — The Missing Point

## The bug

Mission 1 teaches **variables**. The mission brief: "Fly your wau, collect
coins, and watch your score grow." The intentional bug lives in the
`collectCoin()` function:

```js
function collectCoin() {
  score += 0;
}
```

Coins ARE collected — the COIN_COLLECTED event fires, the coin disappears,
the coin counter grows — but the score never moves, because adding 0 changes
nothing. The player page shows the bug callout "Something isn't right!" when a
coin is collected but the score stays at 0.

## How to guide the student

- The student should run the game first and observe: coins collected, score
  still 0. Expected behaviour vs observed behaviour is the key contrast.
- Guide them to read the body of `collectCoin()` and ask: "what number is
  being added to score each time?"
- The fix must change the `0` to a positive number (the reference fix is
  `score += 1;`). Any positive value makes the score move; the validator's
  reference rule expects `score += 1`.
- In blocks mode this is the `score += 0` assign block — change the number
  field in the "score change" block.

## What this mission teaches

- A variable only changes when the code actually changes it: `score += 0`
  reads score, adds zero, and writes the same value back.
- `+=` is "add and store": `score += 1` means score becomes score + 1.
- The score display in the HUD reflects the `score` variable — if the variable
  never changes, the display never changes, even when other things (coin
  count) do.

## Common wrong guesses students make

- Editing the HUD or coin counter instead of the score assignment — the coin
  counter already works; the score line is the problem.
- Adding a whole new function instead of fixing the existing assignment.
- Writing `score =+ 1` in text mode (score is set to 1 every time, which looks
  similar but resets) — in this mission's editor the assign block always uses
  the `+=` form, so guide them to change the number, not the operator.
