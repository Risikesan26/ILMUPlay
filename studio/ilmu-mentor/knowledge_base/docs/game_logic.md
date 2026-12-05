# Game Logic

## Game state

A game remembers its state in variables: score, lives, level, timer, isGameOver.
Every rule of the game is expressed as conditions and updates on these variables.

```js
let score = 0;
let lives = 3;
let isGameOver = false;

function loseLife() {
  lives -= 1;
  if (lives <= 0) {
    isGameOver = true;
    showGameOverScreen();
  }
}
```

## Common game-logic bugs

- Win/lose condition that never triggers because of a boundary mistake: `if (score > 100)` when the game awards exactly 100 points. Use `>=` if reaching 100 should win.
- Score changes but the on-screen display is never refreshed — the value is right but the player sees the old number. Always re-render after updating state.
- Lives going below zero: `lives -= 1` can reach -1 and the game keeps going. Check `lives <= 0`.
- Resetting state at the wrong time, e.g. setting score to 0 inside the game loop, so it resets every frame.
- Duplicate logic: the score is increased in two places, so collecting one star adds points twice.
- Timer bugs: counting seconds by adding `1` every frame instead of using elapsed time, so the timer runs far too fast.

## The game loop

Most games follow a loop every frame:
1. Read input (keys, clicks).
2. Update positions and game state.
3. Check collisions and rules.
4. Draw everything.

Logic placed in the wrong phase misbehaves: drawing before updating shows one-frame-old positions; collision checks before movement miss fast objects.

## Order of operations

Order matters: collecting a star should add score, then check whether the player has enough points to win. If the win check runs before the score update, the player wins one star late.

## Game logic in block-based programming

The same ideas map to blocks: variables hold score and lives, "if" blocks test win/lose rules, and a forever loop keeps the game running.
"Set score to 0" belongs at the start (green flag), not inside the forever loop.
