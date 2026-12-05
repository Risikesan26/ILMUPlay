# Wau Adventure — Game Design

A 2D side-scrolling arcade game inspired by traditional Malaysian wau bulan
kites. The player flies a kite over paddy fields, collects coins, and dodges
obstacles — while hunting deliberately introduced programming bugs.

## Environment

- Malaysian countryside: paddy fields, distant mountains, kampung houses on
  stilts, coconut trees, blue skies, moving clouds.
- Three parallax layers scroll at different speeds; world speed scales with
  difficulty and doubles during boost.

## Player

A colourful wau bulan kite with:
- Four-direction movement (D-pad / arrow keys / WASD).
- Gentle floating (bob) animation and a three-segment animated tail.
- Collision feedback: invincibility flash after a hit.
- Shield aura (A button) and boost stretch (B button).

## Gameplay rules

| Rule | Value |
|---|---|
| Lives | 3 |
| Coin value | +1 score (mission-dependent program) |
| Collision cost | −1 life (cooldown: 60 frames, engine-owned) |
| Shield duration | 150 frames (~2.5 s) |
| Boost duration | 90 frames, ×2.2 world speed |
| Difficulty ramp | every 1800 frames (~30 s): +15% scroll speed |
| Obstacle wave | 5 at start, then periodic spawns |

Obstacles alternate between storm clouds and birds; some drift vertically and
bounce off the sky bounds. Coins spawn off-screen right and scroll left.

## Controls

| Control | Action |
|---|---|
| D-pad / arrows / WASD | Move the kite |
| A button / K | Shield |
| B button / L | Boost |
| Pause | Pause overlay (resume / restart / library) |
| Restart | Fresh run |
| Debug | Open bug investigation |

The on-screen D-pad and A/B buttons use multitouch bindings — moving while
activating shield/boost works. Touch-cancel releases held inputs (no stuck
joystick).

## The bug discovery loop

1. **Play** — the student flies with the mission's *buggy* program active.
2. **Discover** — abnormal behaviour fires a non-disruptive toast ("You
   collected a coin, but your score did not change").
3. **Investigate** — the Debug button (or toast) opens a bug report with
   observed vs expected behaviour, without revealing the fix.
4. **Fix** — the debug workspace shows editable code with run/test/reset.
5. **Replay** — validation passes → the repaired program now drives the same
   live engine; the student sees the score actually increase.
6. **Master** — a completion screen explains the concept and unlocks the next
   mission.

## Missions

| # | Title | Concept | Buggy behaviour | Fix |
|---|---|---|---|---|
| 1 | The Missing Score | Variables & assignment | `score += 0` — coins don't score | `score += 1` |
| 2 | The Confused Kite | Arithmetic & coordinates | UP moves the kite down | `dy = -speed` for UP |
| 3 | The Invisible Collision | Conditions & Boolean logic | `if (!isColliding)` — hits cost nothing | `if (isColliding)` |
| 4 | The Lonely Obstacle | Loops | `i < 1` — one obstacle spawns | `i < 5` |
| 5 | The Broken Shield | Functions & return values | `return false` — shield never blocks | `return shieldActive` |

Each mission replaces exactly one engine seam with the student's program;
all other mechanics stay at reference behaviour, so only one bug is ever
active. Previously repaired mechanics remain fixed for later missions
(enforced by regression scenarios inside each mission's suite).

## Learning objectives

1. **Variables** — values are stored and updated (`score += 1`).
2. **Coordinates** — screen y grows downward; up = smaller y.
3. **Conditions** — `!` flips a Boolean; `if` tests the real condition.
4. **Loops** — the loop bound decides repetition count.
5. **Functions** — parameters in, return values out; logic that answers
   questions when called.

## After the missions

Free flight mode: the fully repaired game remains playable for score chasing,
with best score persisted locally.
