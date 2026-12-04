# Wau Adventure Mission 5 — Broken Special Power

## The bug

Mission 5 teaches **functions** and is the advanced mission. The mission
brief: using the Wind Boost power should speed the wau up, but nothing happens
when the power is used. Two functions are involved:

```js
function usePower() {
  score += 1;
}

function activateWindBoost() {
  speed += 5;
}
```

`activateWindBoost()` is written correctly and does raise `speed` by 5 — but
nobody calls it. The power button handler `usePower()` never calls
`activateWindBoost()`, so the boost function sits unused and the wau's speed
never changes.

## How to guide the student

- Ask: "when you press the power button, which function runs? And which
  function SHOULD make the wau faster?" Two different functions — that gap is
  the clue.
- Guide them to `usePower()` and ask what it currently does (adds 1 to score)
  versus what a power button should do.
- The fix adds a call inside `usePower()`:

```js
function usePower() {
  activateWindBoost();
}
```

- In blocks mode: add a "run activateWindBoost" call block inside the
  "function usePower" block.

## What this mission teaches

- Defining a function is not the same as using it: `activateWindBoost()` was
  perfect, but unused. A function runs only when something calls it.
- The call is just the name with brackets: `activateWindBoost();`.
- Button handlers are functions too — `usePower()` runs when the button is
  pressed, so anything the power should do must happen inside it (or in a
  function it calls).
- Fixing "nothing happens" bugs often means asking "is the right function
  connected to the right event?" — not "is the maths right?".

## Common wrong guesses students make

- Editing `activateWindBoost()` (e.g. changing 5 to a bigger number) — it was
  never called, so no change there matters.
- Making `usePower()` add more score — score isn't the power's job.
- Calling `activateWindBoost()` from a different function that never runs —
  the call must live inside `usePower()` for the button to trigger it.
