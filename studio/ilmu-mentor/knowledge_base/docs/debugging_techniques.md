# Debugging Techniques

## The debugging mindset

A bug means the program's behaviour differs from what you expected.
Debugging is detective work: gather clues, form a guess (hypothesis), test it, and repeat. Guessing randomly at code rarely works; following clues does.

## Step 1: Reproduce the bug

Make the bug happen on purpose. Note the exact steps: "press left arrow, then touch the wall".
If you cannot reproduce it, you cannot test a fix.

## Step 2: Describe expected vs actual

Write down two sentences:
- Expected: the character should stop at the wall.
- Actual: the character walks through the wall.

The difference between these sentences points to the code that is responsible.

## Step 3: Narrow the location

- Read the error message in the console — it names the line and the problem (e.g. "scroe is not defined").
- Trace the path: which functions run between input and result? The bug lives somewhere on that path.
- Cut the program in half mentally: does the bug happen before or after this point?

## Step 4: Print debugging (console.log)

Add temporary prints to see values while the program runs:

```js
console.log("score before:", score);
addScore(10);
console.log("score after:", score);
```

If the prints show the wrong value, the bug is before that point. If they show the right value but the game misbehaves, the bug is after it (often in the drawing/display step).

## Step 5: Change one thing at a time

Make one small change, then re-test. Changing five things at once hides which change actually fixed (or broke) something.

## Common error messages and what they mean

- `ReferenceError: x is not defined` — the name is misspelled or never declared.
- `NaN` — math on something that is not a number (often undefined).
- `undefined` showing up — a variable or function result was never given a value; check for a missing `return`.
- Nothing happens at all — a function was never called, or an event handler was never attached.
- Page freezes — usually an infinite loop.

## After fixing

Keep the print statements out of the final code, and re-test the whole game once more to make sure the fix did not break something else.
