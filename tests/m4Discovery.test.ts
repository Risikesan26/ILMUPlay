/**
 * T5 regression: Mission 4 automatic bug discovery.
 *
 * Defect: Mission 4 starts with one obstacle instead of five, but no
 * automatic bugDiscovered event was emitted.
 *
 * Contract after the fix:
 * - the faulty program (i < 1) fires the m4 bugDiscovered event once per run
 * - corrected programs (five spawns) never trigger it
 * - restarting with still-faulty code fires it again (once per run)
 * - fixing the code and restarting stops the notifications
 */

import { describe, it, expect, vi } from 'vitest';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { ProgressStore, MemoryBackend } from '../src/storage/progress';
import { MISSIONS } from '../src/missions/missions';
import { parseProgram } from '../src/runtime/parser';
import { createProgramHooks } from '../src/core/programHooks';
import { createGameState, startRun, tick, NEUTRAL_INPUT } from '../src/core/engine';

const CORRECT_M4 = 'function spawnWaveObstacles() { for (let i = 0; i < 5; i++) { spawnObstacle(i); } return 0; }';

/** Store with m1–m3 completed so m4 is unlocked (mission load is transactional). */
function storeWithM4Unlocked(): ProgressStore {
  const store = new ProgressStore(new MemoryBackend());
  for (const mission of MISSIONS.slice(0, 3)) {
    store.completeMission(
      mission.gameId, mission.missionId,
      { version: 1, format: 'text', text: mission.referenceSolution, ast: null },
      1000,
    );
  }
  return store;
}

describe('T5: Mission 4 automatic bug discovery', () => {
  it('the faulty program fires m4 bugDiscovered once per run', () => {
    const engine = new ILMUplayGameEngine({ progressStore: storeWithM4Unlocked() });
    expect(engine.loadMission('m4')).toBe(true);
    // loadMission restores the mission's initial (buggy) program
    const bugListener = vi.fn();
    engine.on('bugDiscovered', bugListener);
    engine.startGame();

    expect(bugListener).toHaveBeenCalledTimes(1);
    expect(bugListener).toHaveBeenCalledWith(
      expect.objectContaining({
        missionId: 'm4',
        reason: expect.stringContaining('five obstacles'),
      }),
    );
    // play some frames — the discovery must not repeat within the run
    for (let i = 0; i < 120; i++) engine.step();
    expect(bugListener).toHaveBeenCalledTimes(1);
  });

  it('corrected programs never trigger the discovery', () => {
    const engine = new ILMUplayGameEngine({ progressStore: storeWithM4Unlocked() });
    engine.loadMission('m4');
    engine.applyStudentCode(CORRECT_M4);
    const bugListener = vi.fn();
    engine.on('bugDiscovered', bugListener);
    engine.startGame();
    for (let i = 0; i < 60; i++) engine.step();
    expect(bugListener).not.toHaveBeenCalled();
  });

  it('restart with faulty code fires the discovery again (once per run)', () => {
    const engine = new ILMUplayGameEngine({ progressStore: storeWithM4Unlocked() });
    engine.loadMission('m4');
    const bugListener = vi.fn();
    engine.on('bugDiscovered', bugListener);
    engine.startGame();               // run 1: faulty → fires
    expect(bugListener).toHaveBeenCalledTimes(1);
    engine.resetGame();               // restart, still faulty
    expect(bugListener).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 120; i++) engine.step();
    expect(bugListener).toHaveBeenCalledTimes(2); // no repeats within runs
  });

  it('fixing the code and restarting stops the notifications', () => {
    const engine = new ILMUplayGameEngine({ progressStore: storeWithM4Unlocked() });
    engine.loadMission('m4');
    const bugListener = vi.fn();
    engine.on('bugDiscovered', bugListener);
    engine.startGame();               // faulty run → 1 discovery
    expect(bugListener).toHaveBeenCalledTimes(1);
    engine.applyStudentCode(CORRECT_M4);
    engine.resetGame();               // restart with the fix
    expect(bugListener).toHaveBeenCalledTimes(1); // no new discovery
    const state = engine.getGameState();
    expect(state.obstacles.length).toBe(5);
  });

  it('engine-level: default hooks (5 obstacles) and faulty hooks (1) behave distinctly', () => {
    // reference wave: no event
    const stateA = createGameState();
    startRun(stateA, createProgramHooks(parseProgram(CORRECT_M4), { missionSeamFunctions: ['spawnWaveObstacles'] }));
    expect(stateA.obstacles.length).toBe(5);
    expect(stateA.events.filter((e) => e.type === 'bugTriggered')).toHaveLength(0);

    // faulty wave: exactly one m4 event, and normal ticks don't add more
    const stateB = createGameState();
    const faulty = createProgramHooks(
      parseProgram('function spawnWaveObstacles() { for (let i = 0; i < 1; i++) { spawnObstacle(i); } return 0; }'),
      { missionSeamFunctions: ['spawnWaveObstacles'] },
    );
    startRun(stateB, faulty);
    expect(stateB.obstacles.length).toBe(1);
    const m4Events = stateB.events.filter((e) => e.type === 'bugTriggered' && e.missionId === 'm4');
    expect(m4Events).toHaveLength(1);
    for (let i = 0; i < 60; i++) tick(stateB, NEUTRAL_INPUT, faulty);
    expect(stateB.events.filter((e) => e.type === 'bugTriggered' && e.missionId === 'm4')).toHaveLength(1);
  });
});
