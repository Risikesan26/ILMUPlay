# Wau Adventure Mission 2 — Wrong Direction

## The bug

Mission 2 teaches **operators**. The mission brief: steer the wau right, but
it drifts the wrong way. The intentional bug lives in `moveRight()`:

```js
function moveRight() {
  x -= 10;
}
```

`x` is the wau's horizontal position, and in screen coordinates x grows to the
RIGHT. `x -= 10` takes 10 away from x, so every time the student steers right,
the wau moves LEFT — the opposite direction.

## How to guide the student

- Ask them to steer right and watch which way the wau actually goes. The
  reversal is the clue.
- Guide them to `moveRight()` and the line that changes `x`. Ask: "does this
  line make x bigger or smaller? Which direction is bigger?"
- The fix is `x += 10;` — add to x to move right. (Moving left would be `-=`.)
- In blocks mode: the "change x by" block's operator dropdown shows `-=`; flip
  it to `+=`.

## What this mission teaches

- `+=` increases a variable; `-=` decreases it.
- Screen coordinates: x measures distance from the LEFT edge, so increasing x
  moves right. (y works the same way downwards in most engines.)
- An operator that's syntactically perfect (`x -= 10` is valid code!) can
  still be logically wrong — the code runs, but it does the opposite of the
  intent. That's why reading the line and asking "what does this DO?" matters
  more than "is this allowed?".

## Common wrong guesses students make

- Assuming the keyboard controls are mixed up — the controls call `moveRight()`
  correctly; the function's body is what's wrong.
- Fixing `fly()` or the coin logic — only `moveRight()` affects steering.
- Thinking `10` is the problem — the amount is fine; the sign (operator) is
  the bug.
