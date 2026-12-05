# Collision Detection

## Bounding-box collision

The simplest collision test asks: do two rectangles overlap?

```js
function isColliding(a, b) {
  return a.x < b.x + b.width &&
         a.x + a.width > b.x &&
         a.y < b.y + b.height &&
         a.y + a.height > b.y;
}
```

All four conditions must be true at once. Remove one and the collision triggers far too often.

## Common collision bugs

- Wrong logical operator: joining the four checks with `||` instead of `&&` makes almost everything "collide", so the player collects stars from across the screen.
- Using `>` instead of `<` in one of the four checks, so collision only works from one direction.
- Forgetting to check both widths/heights, so the condition is one-sided.
- Checking collision only once (outside the game loop) instead of every frame, so fast-moving objects pass through each other.
- Comparing positions that were captured before movement, so the collision uses stale coordinates.
- Never removing the collected item from the list, so the player keeps collecting the same star and the score keeps rising.

## Circle collision

For round objects, compare distances:

```js
const dx = player.x - star.x;
const dy = player.y - star.y;
const dist = Math.sqrt(dx * dx + dy * dy);
if (dist < player.radius + star.radius) {
  collectStar();
}
```

A bug pattern here: comparing against only one radius, or squaring only one side of the comparison.

## What to do when collision is detected

Usually: add score, play a sound, remove or hide the object, and update the display.
Forgetting one of these steps shows up as: score rises but the star stays visible, or the star disappears but score never changes.

## Collision in block-based programming

The "touching … ?" block is a boolean condition — use it inside an "if" block to run collision logic.
The same mistakes appear: putting the "if" outside the forever loop means the check happens only once.
