# Data Types

## Why data types matter

Every value in a program has a type — number, string (text), boolean (true/false), or more complex types like arrays and objects.
Mixing types by accident is one of the most common sources of bugs in games.

JavaScript examples:

```js
let score = 0;          // number
let name = "Ali";       // string
let gameOver = false;   // boolean
let stars = [1, 2, 3];  // array (a list)
```

## Type confusion bugs

- `"5" + 3` gives `"53"` (text glued together) instead of 8, because when one side is text, `+` joins strings.
- Input from a text box or prompt is always a string, even if it looks like a number. Convert it first:

```js
let guess = Number(inputValue); // now it's a number
```

- Comparing `"3" == 3` is true with loose `==` but false with strict `===`. Prefer `===`.
- `NaN` (Not a Number) appears when math is done on something that is not a number, e.g. `undefined + 1`. If you see `NaN`, a variable probably never got a value.

## Checking a type

`typeof value` tells you what you have: `"number"`, `"string"`, `"boolean"`, `"object"`, `"undefined"`.

```js
typeof score;    // "number"
typeof name;     // "string"
```

## Booleans in games

Booleans are perfect for game state: `isGameOver`, `hasKey`, `canJump`.
A common mistake is writing `if (isGameOver = true)` which assigns instead of comparing. Use `if (isGameOver === true)` or just `if (isGameOver)`.
