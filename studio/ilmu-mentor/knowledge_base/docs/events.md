# Events

## What is an event?

An event is something that happens while the program runs: a key press, a mouse click, a timer tick, a sprite touching another sprite.
The program responds by running a handler — a function attached to that event.

```js
window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") moveLeft();
});
```

## Events in games

- Key press → move the player.
- Click → jump or shoot.
- Collision event → collect item, lose a life.
- Timer/frame event → update the game world every frame.

## Common event bugs

- Registering the handler but with the wrong event name (e.g. `"keyDown"` instead of `"keydown"`), so it never fires.
- Attaching the handler inside a loop, so the same handler runs 10 times per key press (score jumps by 10 instead of 1). Attach handlers once.
- Forgetting to prevent the default action, e.g. the page scrolling when arrow keys are used: `event.preventDefault()`.
- Checking the wrong key: `event.key === "left"` instead of `"ArrowLeft"`.
- The handler references a variable that is re-created every frame, so changes are lost.

## Events in block-based programming

Blocks like "when green flag clicked", "when this sprite clicked", and "when space key pressed" are event handlers.
A common block bug is putting game logic inside the wrong event block, e.g. movement inside "when clicked" instead of the forever/loop block, so the player only moves once.

## Event order

Events fire in the order they happen, not the order the code is written.
If two handlers change the same variable, the final value depends on which event fired last — a source of "sometimes it works" bugs.
