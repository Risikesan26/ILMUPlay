# Wau Adventure Mission 4 — Missing Obstacles

## The bug

Mission 4 teaches **loops**. The mission brief: obstacles should appear along
the flight path, but the sky is nearly empty — only one obstacle ever spawns.
The intentional bug lives in `spawnObstacles()`:

```js
function spawnObstacles() {
  repeat (1) {
    spawnObstacle();
  }
}
```

`repeat (1)` runs its body exactly one time, so `spawnObstacle()` is called
once and the mission has a single obstacle instead of a field of them.

## How to guide the student

- Ask: "how many obstacles do you see? How many SHOULD there be?" The gap
  between one and many points at a counting/repetition problem.
- Guide them to the `repeat` inside `spawnObstacles()` and ask: "what does the
  number in repeat (…) control? What happens if it's 1?"
- The fix raises the count — the validator requires at least 2; the mission's
  own hint text suggests 10 (`repeat (10) { spawnObstacle(); }`).
- In blocks mode: the "repeat" block's number input shows 1; increase it.

## What this mission teaches

- `repeat (n)` runs its body n times: repeat (1) executes once, repeat (10)
  ten times. The loop itself works perfectly — the count is the bug.
- Loops are how games build many things from one instruction: obstacles,
  stars, enemies, tiles.
- Changing a loop's count is safe to experiment with — run the game and count
  the obstacles to see the relationship directly.

## Common wrong guesses students make

- Calling `spawnObstacle()` several extra times by hand — works, but messy;
  the mission wants the loop count fixed (and the validator checks the repeat
  statement, not extra calls).
- Fixing `spawnObstacle()` itself — that function is correct; only how OFTEN
  it runs is wrong.
- Writing `repeat (0)` or a negative number "to test" — 0 spawns nothing,
  which is a useful experiment but the opposite of the goal.
