# Wau Adventure Mission 3 — The Invisible Barrier

## The bug

Mission 3 teaches **conditions**. The mission brief: the wau keeps crashing
into obstacles — mountains, towers, even the giant durian cart — even though
the collision check LOOKS like it's there. The intentional bug lives in
`checkObstacle()`:

```js
function checkObstacle() {
  if (isTouching == "no") {
    hitObstacle();
  }
}
```

The condition is inverted: `hitObstacle()` (the crash reaction) runs only when
the wau is NOT touching anything. When the wau really does touch an obstacle,
`isTouching` is `"yes"`, the condition is false, the crash handler never
runs — and from the player's view the collision logic "isn't working".

## How to guide the student

- Have them crash into an obstacle on purpose and observe what happens vs what
  should happen (the game should react — hitObstacle is the reaction).
- Guide them to the `if` condition inside `checkObstacle()` and ask: "when
  isTouching is 'yes' — is your condition true or false? What runs then?"
- Trace both cases out loud: isTouching "yes" → condition false → nothing;
  isTouching "no" → condition true → crash reaction at the wrong moment.
- The fix compares to `"yes"`: `if (isTouching == "yes") { hitObstacle(); }`.
- In blocks mode: the comparison block's right-side dropdown shows `"no"`;
  switch it to `"yes"`.

## What this mission teaches

- An `if` runs its body only when the condition is TRUE.
- `==` compares two values; `isTouching == "no"` is true exactly when the wau
  is NOT touching — logically the opposite of "did we hit something".
- Inverting a comparison is one of the most common logic bugs in games: the
  code is valid and runs, but the condition tests the wrong case.
- Reading a condition as a question ("when is this true?") is the detective
  habit that catches inverted logic.

## Common wrong guesses students make

- Adding more obstacles or changing speed — the crash logic, not the world,
  is broken.
- Deleting the `if` so `hitObstacle()` always runs — that crashes the wau on
  every frame, worse than before.
- Comparing to `1` or `true` — `isTouching` holds the strings `"yes"` or
  `"no"` in this game, so the comparison must use `"yes"`.
