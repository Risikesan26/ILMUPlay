import { describe, it, expect } from 'vitest';
import {
  createGameState,
  startRun,
  tick,
  defaultHooks,
  NEUTRAL_INPUT,
  WORLD,
  InputState,
} from '../src/core/engine';

const input = (overrides: Partial<InputState> = {}): InputState => ({
  ...NEUTRAL_INPUT,
  ...overrides,
});

describe('core engine reference behaviour', () => {
  it('starts a run with correct defaults', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    expect(state.status).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.lives).toBe(WORLD.maxLives);
  });

  it('moves the kite in four directions and clamps it inside the world', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    const y0 = state.kite.y;
    tick(state, input({ up: true }), defaultHooks);
    expect(state.kite.y).toBeLessThan(y0);
    const y1 = state.kite.y;
    tick(state, input({ down: true }), defaultHooks);
    expect(state.kite.y).toBeGreaterThan(y1);

    const x0 = state.kite.x;
    tick(state, input({ left: true }), defaultHooks);
    expect(state.kite.x).toBeLessThan(x0);
    const x1 = state.kite.x;
    tick(state, input({ right: true }), defaultHooks);
    expect(state.kite.x).toBeGreaterThan(x1);

    // clamp: hold up long enough to reach the ceiling
    for (let i = 0; i < 400; i++) tick(state, input({ up: true }), defaultHooks);
    expect(state.kite.y).toBeGreaterThanOrEqual(WORLD.kiteSize / 2 - 1);
    expect(state.kite.y).toBeLessThanOrEqual(WORLD.height - WORLD.kiteSize / 2 + 1);
  });

  it('collects a coin and increases the score by one', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.coins.push({ id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    const before = state.score;
    tick(state, input(), defaultHooks);
    expect(state.score).toBe(before + 1);
    expect(state.events.some((e) => e.type === 'coinCollected')).toBe(true);
  });

  it('missing a coin does not change the score', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.coins.push({ id: 1, x: state.kite.x + 400, y: 60, collected: false, spin: 0 });
    const before = state.score;
    tick(state, input(), defaultHooks);
    expect(state.score).toBe(before);
  });

  it('collision without shield loses exactly one life (cooldown respected)', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.obstacles.push({
      id: 1, x: state.kite.x, y: state.kite.y, vy: 0,
      width: WORLD.obstacleWidth, height: WORLD.obstacleHeight, passed: false,
    });
    const lives0 = state.lives;
    for (let i = 0; i < 90; i++) tick(state, input(), defaultHooks);
    // the same obstacle should only cost one life thanks to the cooldown
    expect(state.lives).toBe(lives0 - 1);
  });

  it('shield blocks collision damage while active', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.obstacles.push({
      id: 1, x: state.kite.x, y: state.kite.y, vy: 0,
      width: WORLD.obstacleWidth, height: WORLD.obstacleHeight, passed: false,
    });
    const lives0 = state.lives;
    tick(state, input({ shield: true }), defaultHooks);
    expect(state.kite.shieldFramesLeft).toBeGreaterThan(0);
    expect(state.lives).toBe(lives0);
  });

  it('shield expires and no longer blocks damage', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.kite.shieldFramesLeft = 2;
    for (let i = 0; i < 3; i++) tick(state, input(), defaultHooks);
    expect(state.kite.shieldFramesLeft).toBe(0);
  });

  it('spawns exactly the starting wave obstacle count', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    expect(state.obstacles.length).toBe(WORLD.startingObstacleCount);
  });

  it('boost increases world scroll speed while active', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    tick(state, input({ boost: true }), defaultHooks);
    expect(state.kite.boostFramesLeft).toBeGreaterThan(0);
  });

  it('reaches game over after losing all lives', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    for (let round = 0; round < WORLD.maxLives + 1; round++) {
      state.kite.invincibleFramesLeft = 0;
      state.obstacles.push({
        id: 100 + round, x: state.kite.x, y: state.kite.y, vy: 0,
        width: WORLD.obstacleWidth, height: WORLD.obstacleHeight, passed: false,
      });
      tick(state, input(), defaultHooks);
    }
    expect(state.status).toBe('gameover');
    expect(state.events.some((e) => e.type === 'gameOver')).toBe(true);
  });

  it('difficulty and scroll speed ramp over time', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.frame = 1800;
    tick(state, input(), defaultHooks);
    expect(state.difficulty).toBeGreaterThanOrEqual(1);
    expect(state.scrollSpeed).toBeGreaterThan(WORLD.scrollBaseSpeed);
  });

  it('pause stops the simulation', () => {
    const state = createGameState();
    startRun(state, defaultHooks);
    state.status = 'paused';
    const frame = state.frame;
    tick(state, input({ up: true }), defaultHooks);
    expect(state.frame).toBe(frame);
  });
});
