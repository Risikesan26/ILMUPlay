# Coordinates and Movement

## The coordinate system

In most game engines and canvas graphics, positions are given as (x, y):
- x grows to the right.
- y usually grows **downwards** in screen coordinates (unlike math class!).

```js
player.x = 100; // 100 pixels from the left
player.y = 200; // 200 pixels from the TOP
```

Moving the player means changing these numbers:

```js
player.x += 5;  // move right
player.x -= 5;  // move left
player.y += 5;  // move DOWN (screen coordinates)
player.y -= 5;  // move UP
```

## Common coordinate bugs

- Reversed directions: pressing "up" increases y, so the character moves down. Remember: in screen coordinates up is minus y.
- Swapping x and y: `player.x = player.y` makes the character jump diagonally.
- Updating the wrong variable, e.g. changing a local copy `x` instead of `player.x`.
- Movement speed of 0, or the speed variable never set, so the character does not move at all.
- Using `=` instead of `+=` for movement: `player.x = 5` teleports the character to x=5 instead of moving it 5 pixels.

## Boundaries

To keep a player inside the screen:

```js
if (player.x < 0) player.x = 0;
if (player.x > 800) player.x = 800;
```

Off-by-one and wrong-boundary bugs here make players stuck in walls or able to walk off-screen.

## Smooth movement

Movement is usually applied every frame inside the game loop, a small step at a time (e.g. 5 pixels per frame).
If movement code is placed outside the loop, it runs only once and the character moves a single step.

## Coordinates in block-based programming

Blocks like "change x by 10" and "go to x: y:" work the same way: y is measured from the top-left in most editors, and "change x by 10" moves right, "change x by -10" moves left.
