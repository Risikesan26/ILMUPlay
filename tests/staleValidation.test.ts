/**
 * T3 regression: the stale validation API defect.
 *
 * Defect: apply a valid solution, then applyStudentCode('function broken(')
 * (which fails), then validateSolution() with NO arguments — the previous
 * valid solution was incorrectly accepted.
 *
 * Contract after the fix (all five missions):
 * - a failed apply invalidates the current draft
 * - no-argument validateSolution() returns a syntax failure, never the
 *   last-known-good program
 * - validateSolution(brokenText) also fails (explicit path)
 * - mission completion/progression is blocked
 * - gameplay recovery keeps the game playable on the last-known-good
 *   program — but that program is never used to mark the answer correct
 */

import { describe, it, expect } from 'vitest';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { ProgressStore, MemoryBackend } from '../src/storage/progress';
import { MISSIONS } from '../src/missions/missions';

const solutions: Record<string, string> = {
  m1: 'function onCoinCollected(score) { score += 1; return score; }',
  m2: 'function applyVerticalMove(up, down, speed) { let dy = 0; if (up) { dy = -speed; } if (down) { dy = speed; } return dy; }',
  m3: 'function shouldLoseLife(isColliding, shielded) { if (isColliding && !shielded) { return true; } return false; }',
  m4: 'function spawnWaveObstacles() { for (let i = 0; i < 5; i++) { spawnObstacle(i); } return 0; }',
  m5: 'function canBlockDamage(shieldActive) { return shieldActive; }',
};

/** Unlock all missions in a fresh store (each completed in chain order). */
function unlockedStore(): ProgressStore {
  const store = new ProgressStore(new MemoryBackend());
  for (const mission of MISSIONS) {
    store.completeMission(
      mission.gameId, mission.missionId,
      { version: 1, format: 'text', text: solutions[mission.missionId]!, ast: null },
      1000,
    );
  }
  return store;
}

describe('T3: stale validation API — all five missions', () => {
  it.each(MISSIONS.map((m) => [m.missionId, m]))(
    'mission %s: no-argument validation after failed apply fails with syntax error',
    (missionId) => {
      const engine = new ILMUplayGameEngine({
        progressStore: unlockedStore(),
      });
      engine.loadMission(missionId as string);
      engine.startGame();

      // 1. apply a valid solution
      const good = engine.applyStudentCode(solutions[missionId as string]!);
      expect(good.ok).toBe(true);

      // 2. replace with broken syntax — apply fails
      const bad = engine.applyStudentCode('function broken(');
      expect(bad.ok).toBe(false);
      expect(bad.error).toBeTruthy();

      // 3. no-argument validateSolution: must NOT accept the old program
      const noArg = engine.validateSolution();
      expect(noArg?.passed).toBe(false);
      expect(noArg?.errorCategory).toBe('syntax');

      // 4. explicit validation of the broken text also fails
      const explicit = engine.validateSolution('function broken(');
      expect(explicit?.passed).toBe(false);
    },
  );

  it('a failed apply blocks mission completion and progression', () => {
    const store = new ProgressStore(new MemoryBackend());
    // unlock m2 by completing m1
    store.completeMission('wau-adventure', 'm1',
      { version: 1, format: 'text', text: solutions.m1!, ast: null }, 1000);

    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m2');
    engine.applyStudentCode(solutions.m2!);
    engine.applyStudentCode('function broken(');
    const result = engine.validateSolution();
    expect(result?.passed).toBe(false);
    // m2 NOT completed → m3 stays locked
    expect(store.isCompleted('wau-adventure', 'm2')).toBe(false);
    const lockedLoad = engine.loadMission('m3');
    expect(lockedLoad).toBe(false);
  });

  it('gameplay recovery uses the last-known-good program (never for validation)', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission('wau-adventure', 'm1',
      { version: 1, format: 'text', text: solutions.m1!, ast: null }, 1000);
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m2');
    engine.startGame();

    // valid draft applied, then broken
    engine.applyStudentCode(solutions.m2!);
    engine.applyStudentCode('function broken(');

    // the game must still be PLAYABLE (last-good program on the seams):
    // a coin collected scores via the m1 student program
    const state = engine.getGameState();
    state.coins.push({
      id: 4242, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    expect(() => engine.step()).not.toThrow();
    expect(state.score).toBe(1); // m1's +1 (student program still active)

    // ...but validation of the broken draft still fails
    const result = engine.validateSolution();
    expect(result?.passed).toBe(false);
    expect(result?.errorCategory).toBe('syntax');
  });

  it('recovering with a new valid draft restores normal validation', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission('wau-adventure', 'm1',
      { version: 1, format: 'text', text: solutions.m1!, ast: null }, 1000);
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m2');
    engine.applyStudentCode(solutions.m2!);
    engine.applyStudentCode('function broken(');   // invalid
    expect(engine.validateSolution()?.passed).toBe(false);

    // student fixes the draft
    const fixed = engine.applyStudentCode(solutions.m2!);
    expect(fixed.ok).toBe(true);
    const result = engine.validateSolution();
    expect(result?.passed).toBe(true);
    expect(store.isCompleted('wau-adventure', 'm2')).toBe(true);
  });
});
