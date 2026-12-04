# Wau Adventure

## The game

Wau Adventure is the beginner game in ILMUplay: the student flies a traditional
wau bulan (a Malaysian moon-kite) over paddy fields and kampung rooftops,
collecting shimmering coins and dodging obstacles such as mountains, towers,
and the giant durian cart.

The student is a "debug detective": every mission ships with working game code
that hides exactly one intentional bug. The game runs in the studio editor in
two modes — Blockly blocks and a Monaco text editor — and both edit the same
program, so a fix made in one mode shows up in the other.

## The missions

Wau Adventure has five missions in a fixed order. Each teaches one programming
concept and hides one bug:

1. **Mission 1 — "The Missing Point"** (variables): coins are collected but the
   score never increases. The bug lives inside `collectCoin()`.
2. **Mission 2 — "Wrong Direction"** (operators): the wau moves opposite to the
   steering. The bug lives inside `moveRight()`.
3. **Mission 3 — "The Invisible Barrier"** (conditions): the wau crashes even
   though the collision check seems present. The bug lives inside `checkObstacle()`.
4. **Mission 4 — "Missing Obstacles"** (loops): only one obstacle ever spawns.
   The bug lives inside `spawnObstacles()`.
5. **Mission 5 — "Broken Special Power"** (functions): the Wind Boost never
   fires when the power is used. The bug lives inside `usePower()`.

## The game's code subset

Students edit a tiny JavaScript-like subset, not full JavaScript. A program is
a list of functions, and each statement is one of:

- assignment: `score += 1;` (targets like `score`, `x`, `speed`; operators `=`, `+=`, `-=`)
- call: `fly();` or `activateWindBoost();`
- if: `if (isTouching == "yes") { ... }`
- repeat: `repeat (3) { ... }`

Variables the game engine knows: `score`, `x`, `speed`, `isTouching`
(`"yes"` or `"no"`), `coins`. Comparisons allowed: `==`, `!=`, `>`, `<`, `>=`, `<=`.
Anything outside the subset (e.g. `let`, `for`, `while`, `console.log`) is
rejected by the editor with a friendly parse error — so tutoring should always
suggest fixes inside this subset.

## Gameplay facts for tutoring

- Flying right increases `x` (screen coordinates: x grows to the right).
- Collecting a coin triggers `collectCoin()` and a COIN_COLLECTED event; the
  HUD score updates only if the score variable actually changed.
- Touching an obstacle triggers `checkObstacle()`; `hitObstacle()` runs when a
  real collision is detected.
- The Wind Boost is a special power: `usePower()` is the button handler, and
  `activateWindBoost()` is the engine function that raises `speed` by 5.
- The validator ("Check Solution") runs deterministic checks on the student's
  code — fixing the code and running the game shows whether the behaviour
  changed (e.g. "the score is now 1" vs "score stayed at 0").
