# Wau Adventure Mission 1 — The Confused Kite

## The bug

Mission 1 teaches **operators and screen coordinates**. The mission brief:
"Make the wau move in the same direction you steer." The intentional bug
lives in the `applyVerticalMove()` function:

```js
function applyVerticalMove(up, down, speed) {
  let dy = 0;
  if (up) {
    dy = speed;
  }
  if (down) {
    dy = -speed;
  }
  return dy;
}
```

Pressing UP makes the kite move DOWN instead of up. Screen coordinates count
y downward from the top, so moving "up" on the screen means a NEGATIVE y
change — but this code assigns a positive `speed` when `up` is pressed.

## How to guide the student

- The student should press UP and watch the kite dive instead of climb.
  Expected behaviour vs observed behaviour is the key contrast.
- Guide them to read the two `dy = ...` lines and ask: "on a screen, does
  the y number get bigger going up or going down?"
- The fix must swap the signs so UP produces `-speed` and DOWN produces
  `+speed`. The sign of the movement is decided by the operator.
- In blocks mode this is the sign/value on the vertical movement block.

## What this mission teaches

- Screen coordinates put (0,0) at the top-left: y increases downward.
- Operators decide how values change: `dy = speed` vs `dy = -speed` are one
  character apart but move the kite in opposite directions.
- Reading the input flags (`up`, `down`) and matching them to the correct
  signed movement is the core of directional control code.

## Common wrong guesses students make

- Editing the joystick or controls instead of the movement function — the
  input arrives correctly; the movement math is the problem.
- Negating `speed` itself at the call site, which reverses both directions.
- Assuming "up" must be positive because it feels natural — the screen
  coordinate system says otherwise, which is the lesson.
