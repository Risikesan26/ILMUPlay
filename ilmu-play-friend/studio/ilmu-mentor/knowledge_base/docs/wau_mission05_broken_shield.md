# Wau Adventure Mission 5 — The Broken Shield

## The bug

Mission 5 teaches **functions and return values** and is the advanced
mission. The mission brief: the shield animation appears, but the kite is
not protected. The intentional bug lives in `canBlockDamage()`:

```js
function canBlockDamage(shieldActive) {
  return false;
}
```

The function ignores its input completely and always returns `false` — so
no matter what the engine passes in, the shield never blocks damage. The
shield glows, but collisions still cost lives.

## How to guide the student

- Ask: "when the shield is glowing and you get hit, which function decides
  whether the damage is blocked?" The engine ASKS `canBlockDamage()`.
- Guide them to the `return` line and ask: "what does this function send
  back? Does it even look at `shieldActive`?"
- The fix returns the parameter: `return shieldActive;` — the engine
  passes in the shield's true/false state, and the function must hand that
  answer back.
- In blocks mode: the return block shows a fixed `false`; switch it to the
  `shieldActive` variable input.

## What this mission teaches

- A function's return value IS its answer to the caller: the engine calls
  `canBlockDamage(shieldActive)` and trusts whatever comes back.
- Parameters are inputs: `shieldActive` arrives as true or false, but the
  buggy function never uses it — a fixed answer replaces real logic.
- `return` ends the function and sends the value back immediately.
- A function that always returns the same constant is rarely useful — the
  power of functions is turning inputs into answers.

## Common wrong guesses students make

- Returning `true` always — then everything is blocked with no shield, and
  the game becomes invincible (the tests check shielded AND unshielded
  cases).
- Editing the shield animation or timer — the visuals work; the decision
  function is the bug.
- Checking the shield recharge logic — recharge is fine; the answer
  function ignores its input.
