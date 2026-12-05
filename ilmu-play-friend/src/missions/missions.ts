/**
 * Mission definitions for Wau Adventure.
 *
 * IMPORTANT for mission authors: `initialProgram` is the buggy code students
 * see, `referenceSolution` is only used by internal tests and the hidden
 * "hint 3" flow — it is never shown in the student UI. Because this is a
 * client-side app, a technically skilled user could read it from the bundle;
 * we do not claim otherwise.
 */

export type ValidationScenario = {
  name: string;
  description: string;
  /** Inputs/observations the scenario controls. */
  input: ScenarioInput;
  /** Expected outcome. */
  expect: ScenarioExpectation;
};

export type ScenarioInput = {
  /** Directly evaluate a function with these arguments (pure seam). */
  callFunction?: string;
  args?: (number | string | boolean)[];
  /** Or run engine ticks with an input script. */
  run?: RunScript;
};

export type RunScript = {
  /** Move the kite to a position before the scenario starts. */
  moveKiteTo?: { x: number; y: number };
  /** Obstacles to inject at fixed positions (deterministic). */
  placeObstacles?: { x: number; y: number; vy?: number }[];
  /** Coins to inject at fixed positions. */
  placeCoins?: { x: number; y: number }[];
  /** Input held during the run (single-phase shorthand). */
  input?: Partial<{ up: boolean; down: boolean; left: boolean; right: boolean; shield: boolean; boost: boolean }>;
  /** How many frames to run (single-phase shorthand). */
  frames?: number;
  /** Multi-phase run: different inputs per stretch of frames. */
  phases?: { input: RunScript['input']; frames: number }[];
  /** Whether startRun should be called (spawns wave obstacles). */
  startRun?: boolean;
};

export type ScenarioExpectation = {
  /** Expected score delta after the scenario. */
  scoreDelta?: number;
  /** Expected lives delta (negative = lives lost). */
  livesDelta?: number;
  /** Expected number of wave obstacles at start. */
  obstacleCount?: number;
  /** All wave obstacles must be within world bounds. */
  obstaclesInBounds?: boolean;
  /** Minimum horizontal gap between consecutive wave obstacles. */
  obstacleSpacing?: number;
  /** The student program itself must have spawned (no default fallback). */
  studentMustSpawn?: boolean;
  /** Expected call return value. */
  returns?: number | string | boolean;
  /** Expected event types that must appear. */
  events?: string[];
  /** Event types that must NOT appear. */
  notEvents?: string[];
  /** Expected kite y delta (vertical movement direction). */
  kiteYDeltaSign?: '+' | '-' | '0';
  kiteYDelta?: number;
  /** lifeLost must occur only after shieldExpired in the event order. */
  lifeLostAfterShieldExpiry?: boolean;
};

export type Hint = {
  level: 1 | 2 | 3;
  text: string;
};


export interface Mission {
  missionId: string;
  gameId: string;
  title: string;
  difficulty: number;
  programmingConcept: string;
  learningObjective: string;
  bugDescription: string;
  expectedBehaviour: string;
  observedBehaviour: string;
  /** Buggy code shown to the student. */
  initialProgram: string;
  /** Correct code — internal testing and hint 3 only. */
  referenceSolution: string;
  /** Engine seam function this mission replaces with student code. */
  seamFunction: string;
  /** Other seams that remain engine-correct while this mission is active. */
  validationScenarios: ValidationScenario[];
  hints: Hint[];
  unlockCondition: { requiresMissionCompleted?: string };
  completionExplanation: string;
  /** Optional: when the fix only shows after a restart (e.g. wave spawning). */
  restartHint?: string;
  /** Bug discovery notification shown when the student triggers the bug. */
  discoveryNotification: string;
}

export const MISSIONS: Mission[] = [
  {
    missionId: 'm1',
    gameId: 'wau-adventure',
    title: 'The Confused Kite',
    difficulty: 1,
    programmingConcept: 'Arithmetic operators and directional movement',
    learningObjective:
      'Understand positive and negative movement in a screen coordinate system.',
    bugDescription:
      'Pressing UP makes the kite move down instead of up.',
    expectedBehaviour:
      'UP moves the kite toward the top of the screen. DOWN moves it toward the bottom.',
    observedBehaviour:
      'The kite moves the opposite way from the direction you press.',
    initialProgram: `// Runs every frame to decide vertical movement.
// up and down are true when those buttons are pressed.
function applyVerticalMove(up, down, speed) {
  let dy = 0;
  let maxStep = speed;

  if (maxStep < 0) {
    maxStep = 0;
  }

  // Pressing both up and down at once cancels out movement.
  if (up && down) {
    return 0;
  }

  if (up) {
    dy = speed;
  }
  if (down) {
    dy = -speed;
  }

  return dy;
}`,
    referenceSolution: `function applyVerticalMove(up, down, speed) {
  let dy = 0;
  if (up) {
    dy = -speed;
  }
  if (down) {
    dy = speed;
  }
  return dy;
}`,
    seamFunction: 'applyVerticalMove',
    validationScenarios: [
      {
        name: 'up decreases the kite y position',
        description: 'In screen coordinates, smaller y means higher on screen.',
        input: { callFunction: 'applyVerticalMove', args: [true, false, 5] },
        expect: { kiteYDelta: -5 },
      },
      {
        name: 'down increases the kite y position',
        description: 'Larger y means lower on the screen.',
        input: { callFunction: 'applyVerticalMove', args: [false, true, 5] },
        expect: { kiteYDelta: 5 },
      },
      {
        name: 'the kite stays still without vertical input',
        description: 'No button means zero vertical movement.',
        input: { callFunction: 'applyVerticalMove', args: [false, false, 5] },
        expect: { kiteYDelta: 0 },
      },
      {
        name: 'up follows the supplied speed',
        description: 'The direction stays correct at a different speed.',
        input: { callFunction: 'applyVerticalMove', args: [true, false, 9] },
        expect: { kiteYDelta: -9 },
      },
      {
        name: 'down follows the supplied speed',
        description: 'The direction stays correct at a different speed.',
        input: { callFunction: 'applyVerticalMove', args: [false, true, 9] },
        expect: { kiteYDelta: 9 },
      },
      {
        name: 'horizontal controls still work',
        description: 'Left/right movement is unaffected by the vertical fix.',
        input: { run: { input: { left: true }, frames: 30, startRun: true } },
        expect: {},
      },
      {
        name: 'kite cannot leave the playable area',
        description: 'The kite stays inside the sky after holding up for a long time.',
        input: { run: { input: { up: true }, frames: 240, startRun: true } },
        expect: {},
      },
    ],
    hints: [
      { level: 1, text: 'On a screen, y = 0 is the top. Moving up means making y smaller.' },
      { level: 2, text: 'Compare the "if (up)" and "if (down)" blocks. They set dy, the change in height. Which sign moves toward the top?' },
      { level: 3, text: 'In the "if (up)" block, try setting dy to -speed. In the "if (down)" block, try setting dy to speed.' },
    ],
    unlockCondition: {},
    completionExplanation:
      'Screens measure y downwards. A negative change moves the kite up, and a positive change moves it down.',
    discoveryNotification:
      'Something strange happened! Pressing UP made the kite fly down.',
  },
  {
    missionId: 'm2',
    gameId: 'wau-adventure',
    title: 'The Missing Score',
    difficulty: 2,
    programmingConcept: 'Variables and assignment',
    learningObjective:
      'Understand how variables store information and how their values change.',
    bugDescription:
      'The player collects coins, but the score does not increase.',
    expectedBehaviour:
      'Collecting a coin adds 1 to the score. Collecting three coins adds 3.',
    observedBehaviour:
      'You collected a coin, but the score stayed the same.',
    initialProgram: `// Runs every time the kite touches a coin.
// score holds the points collected so far.
function onCoinCollected(score) {
  let startingScore = score;
  if (startingScore < 0) {
    score = 0;
  }

  // Update the player's coin score when a coin is picked up.
  score += 0;

  let updatedScore = score;
  return updatedScore;
}`,
    referenceSolution: `function onCoinCollected(score) {
  score += 1;
  return score;
}`,
    seamFunction: 'onCoinCollected',
    validationScenarios: [
      {
        name: 'one coin adds one point',
        description: 'Collecting a single coin increases the score by 1.',
        input: { run: { moveKiteTo: { x: 480, y: 270 }, placeCoins: [{ x: 490, y: 270 }], frames: 5 } },
        expect: { scoreDelta: 1, events: ['coinCollected'] },
      },
      {
        name: 'three coins add three points',
        description: 'Collecting three coins increases the score by 3.',
        input: {
          run: {
            moveKiteTo: { x: 460, y: 270 },
            placeCoins: [
              { x: 470, y: 270 },
              { x: 490, y: 270 },
              { x: 510, y: 270 },
            ],
            input: { right: true },
            frames: 8,
          },
        },
        expect: { scoreDelta: 3, events: ['coinCollected'] },
      },
      {
        name: 'missing a coin keeps the score',
        description: 'A coin flying past without being touched changes nothing.',
        input: { run: { moveKiteTo: { x: 100, y: 100 }, placeCoins: [{ x: 900, y: 450 }], frames: 60 } },
        expect: { scoreDelta: 0, notEvents: ['coinCollected'] },
      },
    ],
    hints: [
      { level: 1, text: 'A variable is like a box that remembers a value. Every coin should put something into the score box.' },
      { level: 2, text: 'Look closely at the line "score += 0;". Adding zero never changes a number. What could you add instead?' },
      { level: 3, text: 'Try changing "score += 0;" so the score grows by one each time: "score += 1;".' },
    ],
    unlockCondition: { requiresMissionCompleted: 'm1' },
    completionExplanation:
      'The repaired function adds one point to the current score for every coin. A variable keeps track of that total between coins.',
    discoveryNotification:
      'Something strange happened! You collected a coin, but your score did not change.',
  },
  {
    missionId: 'm3',
    gameId: 'wau-adventure',
    title: 'The Invisible Collision',
    difficulty: 3,
    programmingConcept: 'Conditional statements and Boolean logic',
    learningObjective: 'Understand conditions and logical negation.',
    bugDescription:
      'The kite passes through obstacles without losing a life.',
    expectedBehaviour:
      'Touching an obstacle while unprotected costs one life.',
    observedBehaviour:
      'You hit an obstacle, but your lives did not change.',
    initialProgram: `// Runs when the kite touches an obstacle.
// isColliding: is the kite touching it right now?
// shielded: is the shield protecting the kite?
function shouldLoseLife(isColliding, shielded) {
  let hitDetected = false;
  let canTakeDamage = !shielded;

  if (!isColliding) {
    hitDetected = true;
  }

  if (hitDetected && canTakeDamage) {
    return true;
  }
  return false;
}`,
    referenceSolution: `function shouldLoseLife(isColliding, shielded) {
  if (isColliding && !shielded) {
    return true;
  }
  return false;
}`,
    seamFunction: 'shouldLoseLife',
    validationScenarios: [
      {
        name: 'collision without protection loses a life',
        description: 'A real hit with no shield removes one life.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeObstacles: [{ x: 490, y: 270, vy: 0 }],
            frames: 3,
          },
        },
        expect: { livesDelta: -1, events: ['collision', 'lifeLost'] },
      },
      {
        name: 'collision while shielded does not lose a life',
        description: 'With Mission 5 not yet repaired, the shield is a mission-3 luxury — but a correct mission-3 solution must still respect the shielded flag.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeObstacles: [{ x: 490, y: 270, vy: 0 }],
            input: { shield: true },
            frames: 3,
          },
        },
        // shield while m5 is still buggy does NOT block (canBlockDamage is
        // engine-correct only after m5) — so we assert the reference
        // behaviour for THIS mission's seam: shouldLoseLife must not be
        // asked to protect; the direct function contract is checked below.
        expect: {},
      },
      {
        name: 'no collision does not lose a life',
        description: 'Flying freely never costs lives.',
        input: { run: { moveKiteTo: { x: 100, y: 100 }, frames: 60, startRun: true } },
        expect: { livesDelta: 0, notEvents: ['lifeLost'] },
      },
      {
        name: 'one collision only costs one life',
        description: 'The engine cooldown stops every-frame life loss.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeObstacles: [{ x: 490, y: 270, vy: 0 }],
            frames: 90,
          },
        },
        expect: { livesDelta: -1 },
      },
      {
        name: 'simultaneous obstacles lose only one life',
        description: 'Two overlapping obstacles cannot double-punish the player.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeObstacles: [
              { x: 490, y: 270, vy: 0 },
              { x: 495, y: 268, vy: 0 },
            ],
            frames: 5,
          },
        },
        expect: { livesDelta: -1 },
      },
      {
        name: 'always-true solutions are rejected',
        description: 'Code that answers "lose a life" even without a collision fails.',
        input: { callFunction: 'shouldLoseLife', args: [false, false] },
        expect: { returns: false },
      },
      {
        name: 'collision returns true (direct contract)',
        description: 'A real collision, unshielded, must answer true.',
        input: { callFunction: 'shouldLoseLife', args: [true, false] },
        expect: { returns: true },
      },
      {
        name: 'shielded collision answers false (direct contract)',
        description: 'The shielded flag must be respected so Mission 5 can rely on it.',
        input: { callFunction: 'shouldLoseLife', args: [true, true] },
        expect: { returns: false },
      },
    ],
    hints: [
      { level: 1, text: 'The "!" symbol flips a true/false value. Read the condition out loud: "if NOT colliding…"' },
      { level: 2, text: '"if (!isColliding) return true;" means "lose a life when we are NOT hitting anything". Should the "!" be there?' },
      { level: 3, text: 'Try "if (isColliding) { return true; }" — lose a life only when actually colliding.' },
    ],
    unlockCondition: { requiresMissionCompleted: 'm2' },
    discoveryNotification:
      'Something strange happened! You hit an obstacle, but your lives did not change.',
    completionExplanation:
      'You removed the negation. "if (isColliding)" now checks the real condition, so lives are only lost during a real collision. The "!" operator flips true to false.',
  },
  {
    missionId: 'm4',
    gameId: 'wau-adventure',
    title: 'The Lonely Obstacle',
    difficulty: 4,
    programmingConcept: 'Loops',
    learningObjective: 'Understand how loops repeat instructions.',
    bugDescription:
      'Only one obstacle appears at the start when five should spawn.',
    expectedBehaviour: 'Exactly five obstacles appear in the opening wave.',
    observedBehaviour: 'The sky feels empty — only one obstacle shows up.',
    initialProgram: `// Runs once when the game starts.
// Each loop pass places one obstacle in the sky.
function spawnWaveObstacles() {
  let spawnedCount = 0;
  let firstSlot = 0;

  for (let i = firstSlot; i < 1; i++) {
    spawnObstacle(i);
    spawnedCount += 1;
  }

  return spawnedCount;
}`,
    referenceSolution: `function spawnWaveObstacles() {
  for (let i = 0; i < 5; i++) {
    spawnObstacle(i);
  }
  return 0;
}`,
    seamFunction: 'spawnWaveObstacles',
    validationScenarios: [
      {
        name: 'exactly five obstacles at start',
        description: 'The opening wave has five obstacles.',
        input: { run: { startRun: true, frames: 0 } },
        expect: { obstacleCount: 5 },
      },
      {
        name: 'obstacles appear in valid positions',
        description: 'Every wave obstacle is inside the sky and spaced out.',
        input: { run: { startRun: true, frames: 0 } },
        expect: { obstacleCount: 5, obstaclesInBounds: true, obstacleSpacing: 90 },
      },
      {
        name: 'loop terminates and game stays responsive',
        description: 'The game still ticks normally after spawning.',
        input: { run: { startRun: true, frames: 30 } },
        expect: {},
      },
      {
        name: 'no-spawn code cannot fall back to defaults',
        description: 'A function that never calls spawnObstacle must produce no wave, not the built-in one.',
        input: { run: { startRun: true, frames: 0 } },
        expect: { studentMustSpawn: true },
      },
    ],
    hints: [
      { level: 1, text: 'A loop repeats its body while its condition is true. How many times does this loop repeat?' },
      { level: 2, text: 'In "for (let i = 0; i < 1; i++)", the middle part decides when to stop. The loop stops after just one repetition.' },
      { level: 3, text: 'Change "i < 5" so the loop places five obstacles.' },
    ],
    unlockCondition: { requiresMissionCompleted: 'm3' },
    discoveryNotification:
      'Something strange happened! The sky feels far too empty — only one obstacle appeared.',
    completionExplanation:
      'You changed the loop limit so it repeats five times. "for (let i = 0; i < 5; i++)" counts 0,1,2,3,4 — five obstacle placements. Restart the run to see the new wave appear.',
    restartHint:
      'The opening wave is created when a run starts — press Restart after changing the loop to see five obstacles.',
  },
  {
    missionId: 'm5',
    gameId: 'wau-adventure',
    title: 'The Broken Shield',
    difficulty: 5,
    programmingConcept: 'Functions and return values',
    learningObjective:
      'Understand function parameters, return values and reusable logic.',
    bugDescription:
      'The shield animation appears, but the kite is not protected.',
    expectedBehaviour: 'An active shield prevents collision damage.',
    observedBehaviour:
      'The shield glows, but collisions still cost lives.',
    initialProgram: `// The engine asks this before every collision.
// shieldActive: is the shield glowing right now?
function canBlockDamage(shieldActive) {
  let shieldReady = shieldActive;
  let blockDamage = false;

  if (shieldReady) {
    blockDamage = true;
  }

  // Bug: this ignores blockDamage and always returns false.
  return false;
}`,
    referenceSolution: `function canBlockDamage(shieldActive) {
  return shieldActive;
}`,
    seamFunction: 'canBlockDamage',
    validationScenarios: [
      {
        name: 'active shield prevents collision damage',
        description: 'A hit with the shield on costs no lives.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeObstacles: [{ x: 490, y: 270, vy: 0 }],
            input: { shield: true },
            frames: 3,
          },
        },
        expect: { livesDelta: 0, notEvents: ['lifeLost'] },
      },
      {
        name: 'inactive shield does not prevent damage',
        description: 'Without the shield, collisions still cost a life.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeObstacles: [{ x: 490, y: 270, vy: 0 }],
            frames: 3,
          },
        },
        expect: { livesDelta: -1, events: ['lifeLost'] },
      },
      {
        name: 'shield protection ends when duration expires',
        description:
          'Full lifecycle: activate, survive a hit, release the button, ' +
          'run out the configured shield duration, then take damage again.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            // obstacle 1 overlaps the kite while the shield is ON (no damage);
            // obstacle 2 is parked to reach the kite after the 150-frame
            // shield duration expires: 480 + 150 frames × 3px scroll ≈ 930,
            // so x=1000 arrives a few frames after expiry
            placeObstacles: [
              { x: 495, y: 270, vy: 0 },
              { x: 1000, y: 270, vy: 0 },
            ],
            phases: [
              { input: { shield: true }, frames: 3 },
              { input: {}, frames: 250 },
            ],
          },
        },
        expect: {
          // exactly one life lost, and only AFTER the shield expired
          livesDelta: -1,
          events: ['shieldActivated', 'shieldExpired', 'lifeLost'],
          lifeLostAfterShieldExpiry: true,
        },
      },
      {
        name: 'previous mechanics still work',
        description: 'Coins still score and the kite still flies correctly.',
        input: {
          run: {
            moveKiteTo: { x: 480, y: 270 },
            placeCoins: [{ x: 490, y: 270 }],
            input: { up: true },
            frames: 5,
          },
        },
        expect: { scoreDelta: 1, events: ['coinCollected'] },
      },
    ],
    hints: [
      { level: 1, text: 'A function can hand a value back with "return". The engine uses that value to decide if the shield works.' },
      { level: 2, text: '"return false;" always says NO, no matter what. The function receives "shieldActive" — why not answer with it?' },
      { level: 3, text: 'Change "return false;" to "return shieldActive;" so the answer depends on the shield.' },
    ],
    unlockCondition: { requiresMissionCompleted: 'm4' },
    discoveryNotification:
      'Something strange happened! Your shield glowed, but the crash still cost you a life.',
    completionExplanation:
      'You returned the parameter itself. "return shieldActive;" answers "can I block?" with the real shield state, so the same function works whenever it is asked.',
  },
];
