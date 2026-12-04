# Variables

## What is a variable?

A variable is like a labelled box where a program stores information.
The label is the variable's name and the contents are its value.
A game uses variables to remember things: the player's score, lives, speed, position, or a name typed by the player.

Example (JavaScript):

```js
let score = 0;        // create a box named score, put 0 inside
let playerName = "Ali"; // a box holding text
let lives = 3;        // a box holding a number
```

Once a variable is declared with `let`, you can change its value later using assignment (`=`):

```js
score = 10;   // the box now holds 10
score = score + 5; // the box now holds 15
```

## Common variable mistakes

- Using a variable before declaring it → the program does not know which box you mean (ReferenceError).
- Misspelling the variable name, e.g. declaring `score` but later typing `scroe` — JavaScript treats them as two different things.
- Forgetting to declare with `let`/`const`/`var`, which creates an accidental global variable.
- Confusing `=` (assignment) with `==` (comparison).

## Variables in block-based programming

In Scratch-like block editors, a variable is made with the "Make a Variable" button.
Blocks such as "set score to 0" and "change score by 1" do the same job as `let score = 0` and `score = score + 1`.

## Good habits with variables

- Give variables names that describe their contents: `lives`, `playerSpeed`, `starsCollected`.
- Declare a variable before using it.
- Initialise counters (like score) to 0 at the start of the game, otherwise adding to an undefined variable gives NaN.
