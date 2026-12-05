# Wau Adventure Mission 3 — The Invisible Collision

## The bug

Mission 3 teaches **conditions and Boolean logic**. The mission brief: the
kite passes through obstacles without losing a life. The intentional bug
lives in `shouldLoseLife()`:

```js
function shouldLoseLife(isColliding, shielded) {
  if (!isColliding) {
    return true;
  }
  return false;
}
```

The condition is inverted: the function says a life should be lost only when
the kite is NOT touching anything. When the kite really does touch an
obstacle, `isColliding` is true, `!isColliding` is false, and no life is
lost — from the player's view, collisions simply don't count.

## How to guide the student

- Have them crash into an obstacle on purpose and observe what happens vs
  what should happen (touching an obstacle while unprotected should cost
  one life).
- Guide them to the `if` condition and ask: "when isColliding is true — is
  `!isColliding` true or false? What does the function return then?"
- Trace both cases out loud: not touching → returns true (wrong, lives lost
  with no crash); touching → returns false (the bug).
- The fix tests the real case: a life is lost when colliding AND not
  shielded — `isColliding && !shielded`. The shield part matters: a
  protected hit should be free.
- In blocks mode: fix the condition's inputs so it asks "am I touching and
  not shielded?"

## What this mission teaches

- An `if` runs its body only when the condition is TRUE — so the condition
  must describe exactly the situation you want.
- `!` negates a Boolean; `!isColliding` means "not touching".
- `&&` combines two checks: both must be true.
- Inverting a comparison is one of the most common logic bugs in games: the
  code is valid and runs, but the condition tests the wrong case.
- Reading a condition as a question ("when is this true?") is the detective
  habit that catches inverted logic.

## Common wrong guesses students make

- Returning true always — then every frame costs a life, worse than before.
- Forgetting the shield check — unprotected hits work, but shielded hits
  also cost lives, breaking the shield mission later.
- Comparing to `1` or `"yes"` — `isColliding` is a true/false Boolean in
  this seam, so use it directly.
