import { describe, expect, it } from 'vitest';
import { createGameState, defaultHooks, NEUTRAL_INPUT, startRun, tick, WORLD } from '../src/core/engine';

function launch() {
  const state = createGameState();
  startRun(state, defaultHooks);
  return state;
}

describe('Wau flight handling', () => {
  it('uses the joystick throw and eases to rest after release', () => {
    const light = launch();
    const full = launch();
    for (let frame = 0; frame < 8; frame++) {
      tick(light, { ...NEUTRAL_INPUT, right: true, stickX: .45 }, defaultHooks);
      tick(full, { ...NEUTRAL_INPUT, right: true }, defaultHooks);
    }
    const before = light.kite.x;
    expect(before - WORLD.kiteStartX).toBeCloseTo((full.kite.x - WORLD.kiteStartX) * .45);
    tick(light, NEUTRAL_INPUT, defaultHooks);
    expect(light.kite.x).toBeGreaterThan(before);
    for (let frame = 0; frame < 40; frame++) tick(light, NEUTRAL_INPUT, defaultHooks);
    expect(light.kite.vx).toBe(0);
  });

  it('requires recharge between boosts even if the button stays down', () => {
    const state = launch();
    for (let frame = 0; frame < WORLD.boostDurationFrames + 12; frame++) {
      tick(state, { ...NEUTRAL_INPUT, boost: true }, defaultHooks);
    }
    expect(state.kite.boostFramesLeft).toBe(0);
    expect(state.kite.boostRecharge).toBeGreaterThan(0);
    expect(state.events.filter(event => event.type === 'boostActivated')).toHaveLength(1);
  });

  it('recharges both abilities on a three-coin trail and preserves the coin score', () => {
    const state = launch();
    state.kite.shieldRecharge = 40;
    state.kite.boostRecharge = 50;
    for (let i = 0; i < 3; i++) {
      state.coins.push({ id: i, x: state.kite.x + 2, y: state.kite.y, collected: false, spin: 0 });
      tick(state, NEUTRAL_INPUT, defaultHooks);
    }
    expect(state.score).toBe(3);
    expect(state.lastTailwindFrame).toBe(state.frame);
    expect(state.kite.shieldRecharge).toBe(0);
    expect(state.kite.boostRecharge).toBe(0);
  });
});
