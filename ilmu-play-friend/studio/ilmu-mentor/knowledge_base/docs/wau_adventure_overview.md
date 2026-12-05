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

1. **Mission 1 — "The Confused Kite"** (operators): pressing UP moves the
   kite down. The bug lives inside `applyVerticalMove()`.
2. **Mission 2 — "The Missing Score"** (variables): coins are collected but
   the score never increases. The bug lives inside `onCoinCollected()`.
3. **Mission 3 — "The Invisible Collision"** (conditions): hitting an
   obstacle costs no life. The bug lives inside `shouldLoseLife()`.
4. **Mission 4 — "The Lonely Obstacle"** (loops): only one obstacle spawns
   in the opening wave. The bug lives inside `spawnWaveObstacles()`.
5. **Mission 5 — "The Broken Shield"** (functions): the shield glows but
   blocks no damage. The bug lives inside `canBlockDamage()`.

## The game's code subset

Students edit a tiny JavaScript-like subset in the studio, and the seams the
missions patch are real JavaScript functions on the phone:

- assignment: `score += 1;` (targets like `score`; operators `=`, `+=`, `-=`)
- call and return statements inside functions
- if: `if (isColliding && !shielded) { ... }`
- for-loop: `for (let i = 0; i < 5; i++) { ... }`

Variables the engine passes into seams: `score`, `isColliding`, `shielded`,
`shieldActive`, `up`, `down`, `speed`, `i`. Comparisons and Booleans: `==`,
`!=`, `>`, `<`, `&&`, `!`. When tutoring, reason about the actual code the
mission shows in its editor — never invent functions that are not there.

## Gameplay facts for tutoring

- Screen coordinates: (0,0) is the top-left, y increases DOWNWARD — moving
  up means a negative y change. Mission 1 is exactly about this.
- Collecting a coin calls `onCoinCollected(score)`; the HUD updates only if
  the returned score actually changed.
- Touching an obstacle asks `shouldLoseLife(isColliding, shielded)`; a life
  is lost only when it returns true.
- The opening wave calls `spawnWaveObstacles()` once at run start; the loop
  inside decides how many obstacles appear.
- The engine asks `canBlockDamage(shieldActive)` before every collision —
  its return value decides whether the shield protects.
- The phone's test runner ("Run Code") executes deterministic scenarios on
  the student's code — the result card reports how many game tests passed,
  and only a passing fix is applied to the live game.
