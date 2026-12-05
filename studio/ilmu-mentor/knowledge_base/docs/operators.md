# Operators

## Arithmetic operators

`+` adds, `-` subtracts, `*` multiplies, `/` divides, `%` gives the remainder.

```js
let health = 100 - 25;   // 75
let rows = 10 % 3;       // 1 (remainder)
```

The remainder operator `%` is very useful in games, for example to make something happen every 10th frame, or to wrap a position around a grid.

## Assignment shortcuts

`+=`, `-=`, `*=`, `/=` change a variable and store the result back:

```js
score += 10;       // same as score = score + 10
lives -= 1;        // same as lives = lives - 1
```

A classic bug is using `+=` when a simple `=` was meant, or writing `score =+ 10` (with the plus after the equals) which just sets score to 10.

## Comparison operators

`===` equal to, `!==` not equal to, `>` greater, `<` less, `>=`, `<=`.

Common mistakes:
- Using `=` (assignment) instead of `===` inside an `if` condition.
- Using `==` where type differences matter (`"5" == 5` is true, `"5" === 5` is false).

## Logical operators

`&&` means AND (both sides must be true), `||` means OR (at least one side true), `!` means NOT (flips the value).

```js
if (hasKey && doorIsClosed) { openDoor(); }
if (lives <= 0 || timer === 0) { endGame(); }
```

A frequent bug is using `&&` where `||` is needed: collecting a star OR a coin should both add score, but `&&` requires both to be true at the same time.

## Operator precedence

`*` and `/` happen before `+` and `-`. Use brackets to make the order clear:

```js
let average = (a + b) / 2;
```

Forgetting brackets in `(a + b) / 2` and writing `a + b / 2` divides only b by 2 — a sneaky math bug.
