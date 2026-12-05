# Wau Adventure Mission 4 — The Lonely Obstacle

## The bug

Mission 4 teaches **loops**. The mission brief: exactly five obstacles
should appear in the opening wave, but the sky is nearly empty — only one
obstacle ever spawns. The intentional bug lives in
`spawnWaveObstacles()`:

```js
function spawnWaveObstacles() {
  for (let i = 0; i < 1; i++) {
    spawnObstacle(i);
  }
  return 0;
}
```

The loop condition `i < 1` lets the body run exactly one time, so
`spawnObstacle(i)` is called once and the opening wave has a single
obstacle instead of five.

## How to guide the student

- Ask: "how many obstacles do you see? How many SHOULD there be?" The gap
  between one and five points at a counting/repetition problem.
- Guide them to the loop and ask: "what does the number in `i < 1`
  control? How many times does the body run?"
- The fix raises the count to five (`i < 5`) — the validator expects
  exactly five obstacles, all inside the sky and spaced out.
- In blocks mode: the "repeat" block's number input shows 1; increase it.

## What this mission teaches

- `for (let i = 0; i < n; i++)` runs its body n times: `i < 1` executes
  once, `i < 5` five times. The loop itself works perfectly — the count is
  the bug.
- Loops are how games build many things from one instruction: obstacles,
  stars, enemies, tiles.
- Changing a loop's count is safe to experiment with — run the game and
  count the obstacles to see the relationship directly.
- The loop variable `i` is also used (passed to `spawnObstacle(i)`) to vary
  each obstacle's position.

## Common wrong guesses students make

- Calling `spawnObstacle()` several extra times by hand — works, but messy;
  the mission wants the loop count fixed (and the validator checks the
  wave, not extra calls).
- Fixing `spawnObstacle()` itself — that function is correct; only how
  OFTEN it runs is wrong.
- Writing `i < 0` or a negative number "to test" — 0 spawns nothing, which
  is a useful experiment but the opposite of the goal.
