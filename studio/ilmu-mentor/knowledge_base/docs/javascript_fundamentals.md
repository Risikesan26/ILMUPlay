# JavaScript Fundamentals

## Statements and expressions

A statement is an instruction the program runs; an expression produces a value.
Statements usually end with a semicolon. JavaScript is case-sensitive: `score`, `Score`, and `SCORE` are three different names.

## Declaring variables

```js
let speed = 5;      // can be changed later
const MAX_LIVES = 3; // cannot be changed
var old = 1;        // older style, avoid in new code
```

Assigning to a `const` variable throws an error — a quick way to spot code trying to change something fixed.

## Functions

```js
function greet(name) {
  return "Hello " + name;
}
const msg = greet("Ali");
```

A function must be called to run, and only `return` sends a value back out.

## Strings

Join text with `+` or template literals:

```js
const msg = `Score: ${score}`;
```

Template literals use backticks and `${}` to insert values — handy for on-screen displays.

## Arrays

An ordered list of values:

```js
const stars = [{x: 10, y: 20}, {x: 50, y: 80}];
stars.length;     // how many items
stars[0];         // first item
stars.push(item); // add to the end
```

Off-by-one is common here too: the last item is `stars[stars.length - 1]`, not `stars[stars.length]` (that is undefined).

## Objects

Group related data:

```js
const player = { name: "Ali", x: 0, y: 0, lives: 3 };
player.x += 5;
```

A typo in a property name (e.g. `player.lives` vs `player.life`) silently gives `undefined` instead of an error — always check spelling.

## The console

`console.log(...)` prints values for debugging. Reading the browser console (F12) is the fastest way to find out what a program is really doing.
