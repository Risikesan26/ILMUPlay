# Loops

## For loops

A loop repeats code. A `for` loop is best when you know how many times to repeat:

```js
for (let i = 0; i < 5; i++) {
  drawStar(i * 50, 0);
}
```

The three parts: start (`let i = 0`), continue-while (`i < 5`), step (`i++`).

## While loops

A `while` loop repeats as long as a condition stays true:

```js
while (lives > 0) {
  playRound();
}
```

## Common loop bugs

- Off-by-one error: using `i <= 5` instead of `i < 5` repeats 6 times instead of 5. If a loop places 6 enemies instead of 5, check the boundary.
- Infinite loop: the condition never becomes false (e.g. forgetting `i++`), freezing the game. If the page freezes, suspect an infinite loop.
- Wrong starting value: starting at 1 with `i < 5` runs 4 times; starting at 0 runs 5 times.
- Changing the loop counter inside the loop body, which skips or repeats iterations.
- Using the wrong variable in the condition, e.g. `for (let i = 0; i < 5; j++)` — `j` is never defined or never changes `i`, so the loop never ends or crashes.

## Nested loops

A loop inside a loop draws grids:

```js
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 3; col++) {
    drawTile(col, row);
  }
}
```

A classic nested-loop bug is reusing the same counter name in both loops, so the inner loop disturbs the outer one.

## break and continue

`break` exits the loop immediately; `continue` skips to the next repetition.
A bug pattern: calling `break` too early so later items are never processed.

## Loops in block-based programming

Block editors have "repeat 10 times" and "repeat until" blocks — the same off-by-one and infinite-repeat bugs happen there too.
