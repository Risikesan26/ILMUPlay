/**
 * Core Wau Adventure game state — pure logic, no Phaser, no DOM, no iOS.
 *
 * The engine ticks deterministically with a fixed timestep so the same code
 * drives the rendered game and the headless validation runs.
 */

export const GAME_ID = 'wau-adventure';

export const WORLD = {
  width: 960,
  height: 540,
  kiteStartX: 180,
  kiteStartY: 270,
  kiteSize: 34,
  coinSize: 22,
  obstacleWidth: 46,
  obstacleHeight: 46,
  scrollBaseSpeed: 2.45,
  boostMultiplier: 1.65,
  boostDurationFrames: 90,
  shieldDurationFrames: 150,
  collisionCooldownFrames: 60,
  maxLives: 3,
  invincibleFrames: 90,
  shieldRechargeFrames: 310,
  boostRechargeFrames: 225,
  coinSpawnInterval: 92,
  obstacleSpawnInterval: 330,
  obstacleMinGap: 90,
  startingObstacleCount: 5,
};

export type Vec = { x: number; y: number };

export type Coin = {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  spin: number;
};

export type Obstacle = {
  id: number;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  passed: boolean;
};

export type Kite = {
  x: number;
  y: number;
  bobPhase: number;
  vx: number;
  vy: number;
  shieldRecharge: number;
  boostRecharge: number;
  invincibleFramesLeft: number;
  shieldFramesLeft: number;
  boostFramesLeft: number;
};

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover';

/**
 * The complete game state. Kept as plain data so it can be snapshotted,
 * cloned for validation runs, and rendered by any frontend.
 */
export type GameState = {
  status: GameStatus;
  frame: number;
  score: number;
  coinChain: number;
  lastTailwindFrame: number;
  lives: number;
  difficulty: number;
  scrollSpeed: number;
  kite: Kite;
  coins: Coin[];
  obstacles: Obstacle[];
  nextCoinId: number;
  nextObstacleId: number;
  coinSpawnCountdown: number;
  obstacleSpawnCountdown: number;
  distance: number;
  events: GameEvent[];
};

export type GameEvent =
  | { type: 'coinCollected'; coinId: number; scoreAfter: number }
  | { type: 'coinMissed'; coinId: number }
  | { type: 'collision'; obstacleId: number; livesAfter: number; shielded: boolean }
  | { type: 'obstaclePassed'; obstacleId: number }
  | { type: 'lifeLost'; livesAfter: number }
  | { type: 'gameOver'; finalScore: number }
  | { type: 'shieldActivated' }
  | { type: 'boostActivated' }
  | { type: 'shieldExpired' }
  | { type: 'boostExpired' }
  | { type: 'bugTriggered'; missionId: string; reason: string };

export type InputState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  shield: boolean;
  boost: boolean;
  stickX?: number;
  stickY?: number;
};

export const NEUTRAL_INPUT: InputState = {
  up: false, down: false, left: false, right: false, shield: false, boost: false,
};

/**
 * Program hooks — the seams where student code controls the game.
 * The default implementations are the *correct reference behaviour*.
 * Missions swap these for the student's program at exactly one seam.
 */
export interface GameProgramHooks {
  /** Mission 1 seam: how collecting a coin changes the score. */
  onCoinCollected(state: GameState, coin: Coin): number;
  /** Mission 2 seam: how directional input maps to vertical movement. */
  applyVerticalMove(state: GameState, input: InputState, speed: number): number;
  /** Mission 3 seam: whether a collision should cost a life. */
  shouldLoseLife(state: GameState, isColliding: boolean, shielded: boolean): boolean;
  /** Mission 4 seam: how many obstacles the opening wave contains. */
  spawnWaveObstacles(state: GameState, count: number): Obstacle[];
  /** Mission 5 seam: does the shield block damage right now. */
  canBlockDamage(state: GameState, shieldActive: boolean): boolean;
}

export const defaultHooks: GameProgramHooks = {
  onCoinCollected(state, _coin) {
    return state.score + 1;
  },
  applyVerticalMove(_state, input, speed) {
    let dy = 0;
    if (input.up) dy -= speed;
    if (input.down) dy += speed;
    return dy;
  },
  shouldLoseLife(_state, isColliding, shielded) {
    return isColliding && !shielded;
  },
  spawnWaveObstacles(state, count) {
    const wave: Obstacle[] = [];
    for (let i = 0; i < count; i++) {
      wave.push(makeObstacle(state, i));
    }
    return wave;
  },
  canBlockDamage(_state, shieldActive) {
    return shieldActive;
  },
};

let obstacleIdCounter = 0;

export function makeObstacle(state: GameState, waveIndex: number): Obstacle {
  const id = state.nextObstacleId++;
  obstacleIdCounter = Math.max(obstacleIdCounter, id);
  const margin = 60;
  const y = margin + ((waveIndex * 97) % (WORLD.height - 2 * margin));
  // QA fix: spawn just off the right edge. The old formula scaled x with the
  // wave index, so recurring obstacles appeared thousands of pixels away
  // (x = 5,517 in a 960-unit world) and reached the player far too late.
  // startRun() spreads the opening wave with obstacleMinGap after creation;
  // periodic spawns reuse this same near-edge position.
  return {
    id,
    x: WORLD.width + WORLD.obstacleWidth + 8,
    y,
    vy: ((waveIndex % 2) === 0 ? 1 : -1) * (0.28 + Math.min(state.difficulty, 5) * 0.06),
    width: WORLD.obstacleWidth,
    height: WORLD.obstacleHeight,
    passed: false,
  };
}

export function createGameState(): GameState {
  return {
    status: 'idle',
    frame: 0,
    score: 0,
    coinChain: 0,
    lastTailwindFrame: -180,
    lives: WORLD.maxLives,
    difficulty: 0,
    scrollSpeed: WORLD.scrollBaseSpeed,
    kite: {
      x: WORLD.kiteStartX,
      y: WORLD.kiteStartY,
      bobPhase: 0, vx: 0, vy: 0, shieldRecharge: 0, boostRecharge: 0,
      invincibleFramesLeft: 0,
      shieldFramesLeft: 0,
      boostFramesLeft: 0,
    },
    coins: [],
    obstacles: [],
    nextCoinId: 1,
    nextObstacleId: 1,
    coinSpawnCountdown: WORLD.coinSpawnInterval,
    obstacleSpawnCountdown: WORLD.obstacleSpawnInterval,
    distance: 0,
    events: [],
  };
}

export function pushEvent(state: GameState, event: GameEvent): void {
  state.events.push(event);
}

/** Deep-clone state for snapshots and parallel validation runs. */
export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

/** Distance-based AABB collision with a small forgiveness margin. */
export function checkCollision(
  kite: Kite, box: { x: number; y: number; width: number; height: number },
): boolean {
  const kw = WORLD.kiteSize;
  const margin = 5;
  const kiteLeft = kite.x - kw / 2 + margin;
  const kiteRight = kite.x + kw / 2 - margin;
  const kiteTop = kite.y - kw / 2 + margin;
  const kiteBottom = kite.y + kw / 2 - margin;
  return (
    kiteRight > box.x &&
    kiteLeft < box.x + box.width &&
    kiteBottom > box.y &&
    kiteTop < box.y + box.height
  );
}

/**
 * Advance the game by one fixed frame (1/60s).
 * `hooks` is either the reference behaviour or a student-program adapter.
 */
export function tick(state: GameState, input: InputState, hooks: GameProgramHooks): void {
  if (state.status !== 'playing') return;

  state.frame++;


  // difficulty ramps every 1800 frames (~30s)
  state.difficulty = Math.floor(state.frame / 1800);
  state.scrollSpeed = WORLD.scrollBaseSpeed * (1 + Math.min(5, state.difficulty) * 0.09);

  // ---- kite movement --------------------------------------------------
  const kite = state.kite;
  const moveSpeed = 5;
  const x = input.stickX ?? Number(input.right) - Number(input.left);
  const y = input.stickY ?? Number(input.down) - Number(input.up);
  const length = Math.max(1, Math.hypot(x, y));
  const dx = moveSpeed * x / length;
  const dy = hooks.applyVerticalMove(state, input, moveSpeed * Math.abs(y) / length);
  // A short glide makes release feel like letting out the line. Reversing
  // direction catches the wind immediately, including the buggy steering mission.
  kite.vx = easeVelocity(kite.vx, dx);
  kite.vy = easeVelocity(kite.vy, dy);
  kite.x += kite.vx;
  kite.y += kite.vy;
  kite.bobPhase = (kite.bobPhase + 0.046) % (Math.PI * 2);

  // QA fix: automatic bug discovery for reversed movement (mission 1).
  // Only report when the student is clearly pressing a direction and the
  // kite moves the opposite way — never on natural drift.
  if (input.up && dy > 1) {
    pushEvent(state, {
      type: 'bugTriggered',
      missionId: 'm1',
      reason: 'You pressed UP, but the kite flew down.',
    });
  } else if (input.down && dy < -1) {
    pushEvent(state, {
      type: 'bugTriggered',
      missionId: 'm1',
      reason: 'You pressed DOWN, but the kite flew up.',
    });
  }


  // clamp to playable area
  const half = WORLD.kiteSize / 2;
  kite.x = Math.max(half, Math.min(WORLD.width * 0.55, kite.x));
  kite.y = Math.max(half, Math.min(WORLD.height - half, kite.y));

  // ---- power-ups --------------------------------------------------------
  kite.shieldRecharge = Math.max(0, kite.shieldRecharge - 1);
  kite.boostRecharge = Math.max(0, kite.boostRecharge - 1);
  if (input.shield && kite.shieldRecharge === 0 && state.lives > 0) {
    kite.shieldFramesLeft = WORLD.shieldDurationFrames;
    kite.shieldRecharge = WORLD.shieldRechargeFrames;
    pushEvent(state, { type: 'shieldActivated' });
  }
  if (input.boost && kite.boostRecharge === 0) {
    kite.boostFramesLeft = WORLD.boostDurationFrames;
    kite.boostRecharge = WORLD.boostRechargeFrames;
    pushEvent(state, { type: 'boostActivated' });
  }
  if (kite.shieldFramesLeft > 0) {
    kite.shieldFramesLeft--;
    if (kite.shieldFramesLeft === 0) pushEvent(state, { type: 'shieldExpired' });
  }
  if (kite.boostFramesLeft > 0) {
    kite.boostFramesLeft--;
    if (kite.boostFramesLeft === 0) pushEvent(state, { type: 'boostExpired' });
  }
  if (kite.invincibleFramesLeft > 0) kite.invincibleFramesLeft--;

  // ---- scrolling world --------------------------------------------------
  const worldSpeed = state.scrollSpeed * (kite.boostFramesLeft > 0 ? WORLD.boostMultiplier : 1);

  state.distance += worldSpeed;

  // Coins trace four-point flight lines with room to reposition between them.
  state.coinSpawnCountdown -= worldSpeed;
  if (state.coinSpawnCountdown <= 0) {
    const index = state.nextCoinId - 1;
    const group = Math.floor(index / 4);
    const position = index % 4;
    state.coinSpawnCountdown = WORLD.coinSpawnInterval * (position === 3 ? 2.3 : 0.85);
    state.coins.push({
      id: state.nextCoinId++,
      x: WORLD.width + 30,
      y: WORLD.kiteStartY + Math.sin(group * 1.53) * 119 + Math.sin(position * 0.88) * 29,
      collected: false,
      spin: 0,
    });
  }
  for (const coin of state.coins) {
    coin.x -= worldSpeed;
    coin.spin += 0.15;
  }

  // obstacles
  state.obstacleSpawnCountdown -= worldSpeed;
  if (state.obstacleSpawnCountdown <= 0) {
    state.obstacleSpawnCountdown = WORLD.obstacleSpawnInterval * (1 + 0.15 * Math.sin(state.nextObstacleId));
    state.obstacles.push(makeObstacle(state, state.frame));
  }
  for (const obstacle of state.obstacles) {
    obstacle.x -= worldSpeed;
    obstacle.y += obstacle.vy;
    // gentle bounce within sky bounds
    if (obstacle.y < 40 || obstacle.y > WORLD.height - 40 - obstacle.height) {
      obstacle.vy = -obstacle.vy;
    }
  }

  // ---- coin collection (mission 1 seam) ---------------------------------
  for (const coin of state.coins) {
    if (coin.collected) continue;
    const hit = checkCollision(kite, {
      x: coin.x - WORLD.coinSize / 2,
      y: coin.y - WORLD.coinSize / 2,
      width: WORLD.coinSize,
      height: WORLD.coinSize,
    });
    if (hit) {
      const previous = state.score;
      state.score = hooks.onCoinCollected(state, coin);
      coin.collected = true;
      pushEvent(state, { type: 'coinCollected', coinId: coin.id, scoreAfter: state.score });
      if (state.score > previous && ++state.coinChain === 3) {
        state.coinChain = 0;
        state.lastTailwindFrame = state.frame;
        kite.shieldRecharge = kite.shieldFramesLeft;
        kite.boostRecharge = kite.boostFramesLeft;
      }
      if (state.score === previous) {
        pushEvent(state, {
          type: 'bugTriggered',
          missionId: 'm2',
          reason: 'You collected a coin, but the score did not change.',
        });
      }
    } else if (coin.x < -WORLD.coinSize) {
      state.coinChain = 0;
      coin.collected = true; // mark handled so it can be culled
      pushEvent(state, { type: 'coinMissed', coinId: coin.id });
    }
  }

  // ---- obstacle collisions (missions 3 & 5 seams) ------------------------
  // QA fix: the invulnerability period now gates ALL obstacle damage, so
  // overlapping obstacles cannot drain multiple lives in one hit or push
  // lives below zero, and game-over is emitted exactly once.
  for (const obstacle of state.obstacles) {
    if (kite.x > obstacle.x + obstacle.width && !obstacle.passed) {
      obstacle.passed = true;
      pushEvent(state, { type: 'obstaclePassed', obstacleId: obstacle.id });
    }
    if (obstacle.passed) continue;
    const isColliding = checkCollision(kite, obstacle);
    if (!isColliding) continue;

    // invulnerability frames = engine-owned damage cooldown
    if (kite.invincibleFramesLeft > 0) continue;

    const shieldActive = kite.shieldFramesLeft > 0;
    const shielded = hooks.canBlockDamage(state, shieldActive);
    const shouldLose = hooks.shouldLoseLife(state, isColliding, shielded);

    if (shouldLose) {
      state.lives = Math.max(0, state.lives - 1);
      kite.invincibleFramesLeft = WORLD.invincibleFrames;
      pushEvent(state, {
        type: 'collision',
        obstacleId: obstacle.id,
        livesAfter: state.lives,
        shielded,
      });
      // QA fix: automatic bug discovery when an ACTIVE shield fails to
      // protect (the Mission 5 signature) — damage happened anyway.
      if (shieldActive && !shielded) {
        pushEvent(state, {
          type: 'bugTriggered',
          missionId: 'm5',
          reason: 'Your shield was glowing, but the crash still cost you a life.',
        });
      }
      pushEvent(state, { type: 'lifeLost', livesAfter: state.lives });
      if (state.lives <= 0 && state.status !== 'gameover') {
        state.status = 'gameover';
        pushEvent(state, { type: 'gameOver', finalScore: state.score });
      }
    } else if (isColliding && !shielded && !shouldLose) {
      // collision detected but the program decided no life is lost —
      // the classic Mission 3 bug signature.
      pushEvent(state, {
        type: 'bugTriggered',
        missionId: 'm3',
        reason: 'You hit an obstacle, but no life was lost.',
      });
    }

    // cooldown is engine-owned, outside the student-editable function
    if (isColliding) {
      obstacle.passed = true;
    }
  }

  // ---- culling -----------------------------------------------------------
  state.coins = state.coins.filter((coin) => coin.x > -WORLD.coinSize * 2);
  state.obstacles = state.obstacles.filter(
    (obstacle) => obstacle.x > -WORLD.obstacleWidth * 2,
  );
}

/** Spawn the opening obstacle wave (mission 4 seam). */
export function startRun(state: GameState, hooks: GameProgramHooks): void {
  state.status = 'playing';
  state.frame = 0;
  state.score = 0;
  state.coinChain = 0;
  state.lastTailwindFrame = -180;
  state.lives = WORLD.maxLives;
  state.difficulty = 0;
  state.scrollSpeed = WORLD.scrollBaseSpeed;
  state.kite.x = WORLD.kiteStartX;
  state.kite.y = WORLD.kiteStartY;
  state.kite.vx = state.kite.vy = 0;
  state.kite.shieldRecharge = state.kite.boostRecharge = 0;
  state.kite.shieldFramesLeft = 0;
  state.kite.boostFramesLeft = 0;
  state.kite.invincibleFramesLeft = 0;
  state.coins = [];
  state.obstacles = hooks.spawnWaveObstacles(state, WORLD.startingObstacleCount);
  // spread the opening wave across the right side (makeObstacle now spawns
  // at a single near-edge position; spacing is the engine's job)
  state.obstacles.forEach((obstacle, index) => {
    obstacle.x = WORLD.width + WORLD.obstacleWidth + 8 + index * WORLD.obstacleMinGap;
  });
  state.nextCoinId = 1;
  state.coinSpawnCountdown = WORLD.coinSpawnInterval;
  state.obstacleSpawnCountdown = WORLD.obstacleSpawnInterval;
  state.distance = 0;
  state.obstacleSpawnCountdown += state.obstacles.length * WORLD.obstacleMinGap;
  state.events = [];
  // QA fix (T5 — Mission 4 automatic bug discovery): a wrong-sized opening
  // wave fires the m4 bug event ONCE per run. Emitted from startRun so every
  // restart re-checks the student's current program; corrected programs
  // spawn the expected count and never trigger it. (After the events reset —
  // the run's own event log starts with this discovery.)
  if (state.obstacles.length !== WORLD.startingObstacleCount) {
    pushEvent(state, {
      type: 'bugTriggered',
      missionId: 'm4',
      reason:
        'Something is missing! This obstacle course should have five obstacles. Can you investigate?',
    });
  }
}

function easeVelocity(current: number, target: number): number {
  if (current * target < 0) current = 0;
  const next = current + (target - current) * (target === 0 ? 0.22 : 0.48);
  return Math.abs(next) < 0.025 ? 0 : next;
}
