# Functions

## What is a function?

A function is a named recipe: a block of code you can run again and again by calling its name.

```js
function addScore(points) {
  score += points;
}
addScore(10); // call the function
```

`points` is a parameter — a placeholder that receives the value 10 (an argument) when the function is called.

## Why functions help debugging

Functions split a big program into small named pieces. When a bug appears, you can test each piece separately.
If "collecting a star does not add score", you can look inside `addScore` alone instead of the whole game.

## Common function bugs

- Defining a function but never calling it — the code inside simply never runs.
- Calling a function with the wrong number of arguments: `addScore()` gives `points` the value `undefined`, and `undefined + 10` is NaN.
- Misspelled name: `addscore(10)` instead of `addScore(10)` throws a ReferenceError.
- Forgetting `return`: a function without `return` gives back `undefined`:

```js
function double(n) {
  n * 2;            // bug: result is thrown away
}
function doubleFixed(n) {
  return n * 2;     // correct
}
```

- Expecting a function to change a variable, but it only changes its local copy (see scope below).

## Scope

Variables created inside a function exist only inside it:

```js
function levelUp() {
  let level = 2; // only exists inside levelUp
}
```

If another function tries to read `level`, it gets `undefined` — a common reason a game value mysteriously resets or disappears.
Variables declared at the top of the program (outside all functions) are global and visible everywhere.

## Arrow functions

Modern JavaScript also allows shorter function syntax:

```js
const double = (n) => n * 2;
```

The same rules apply: parameters in brackets, and the value after `=>` is returned.
