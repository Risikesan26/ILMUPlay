# Conditions

## If statements

A condition lets the program choose: run some code only when something is true.

```js
if (score >= 100) {
  winGame();
}
```

`else` runs when the condition is false, and `else if` chains several checks:

```js
if (lives === 0) {
  gameOver();
} else if (lives === 1) {
  showWarning();
} else {
  keepPlaying();
}
```

## Common condition bugs

- Assignment instead of comparison: `if (score = 100)` always runs and destroys the score. Use `===`.
- Reversed operators: writing `>` when `>=` is meant excludes the exact boundary (e.g. a level-up at exactly 100 points never triggers with `score > 100`).
- Wrong logical operator: `&&` instead of `||`, or vice versa.
- Condition never true because of a type mismatch: `"100" === 100` is false even though they look the same.
- A semicolon right after `if (...)` makes the block run always:

```js
if (score >= 100); {   // <- bug: the ; ends the if
  winGame();           // this runs every time
}
```

## Switch statements

Useful when checking one value against many options:

```js
switch (direction) {
  case "left":  x -= 10; break;
  case "right": x += 10; break;
  default: break;
}
```

Forgetting `break` makes execution fall through to the next case — a classic bug where pressing left also moves right.

## Conditions in block-based programming

Block editors use "if … then" and "if … then … else" blocks with hexagonal condition slots.
The same logic rules apply: the condition must evaluate to true for the inner blocks to run.
