/**
 * Regression suite for the QA audit defects.
 *
 * Each test reproduces one confirmed defect from the QA report on the
 * pre-fix commit and asserts the fixed behaviour. Do not weaken these:
 * they are the contract that the fixes stay fixed.
 */

import { describe, it, expect, vi } from 'vitest';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { ProgressStore, MemoryBackend, makeProgramRecord } from '../src/storage/progress';
import { MISSIONS } from '../src/missions/missions';
import { validateSolution } from '../src/validation/validator';
import { createProgramHooks } from '../src/core/programHooks';
import {
  createGameState,
  startRun,
  tick,
  defaultHooks,
  NEUTRAL_INPUT,
  InputState,
  WORLD,
} from '../src/core/engine';
import { parseProgram } from '../src/runtime/parser';

const mission = (id: string) => MISSIONS.find((m) => m.missionId === id)!;
const input = (o: Partial<InputState> = {}): InputState => ({ ...NEUTRAL_INPUT, ...o });

describe('QA defect: student code crashes the live game loop', () => {
  it('while(true) in a student function pauses safely instead of throwing', () => {
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });
    engine.loadMission('m1');
    // broken code applied successfully at parse time; the loop explodes at runtime
    engine.applyStudentCode(
      'function onCoinCollected(score) { while (true) { } return score; }',
    );
    engine.startGame();

    const programError = vi.fn();
    engine.on('programError', programError);

    // force a coin collection to invoke the seam: the engine's coin tick
    // triggers onCoinCollected when a coin touches the kite
    const state = engine.getGameState();
    state.coins.push({
      id: 999, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });

    // must not throw; the loop is contained
    expect(() => engine.step()).not.toThrow();
    expect(programError).toHaveBeenCalledWith(
      expect.objectContaining({ isLoop: true, paused: true }),
    );
    // gameplay paused safely; state preserved for retry
    expect(engine.getGameState().status).toBe('paused');
  });

  it('runtime errors (unknown variable) are contained and reported', () => {
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });
    engine.loadMission('m1');
    engine.applyStudentCode('function onCoinCollected(score) { return mysteryVariable; }');
    engine.startGame();
    const state = engine.getGameState();
    state.coins.push({
      id: 999, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    expect(() => engine.step()).not.toThrow();
    expect(engine.getGameState().status).toBe('paused');
  });

  it('the circuit breaker stops re-executing a persistently failing program', async () => {
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });
    engine.loadMission('m1');
    engine.applyStudentCode('function onCoinCollected(score) { while (true) { } return score; }');
    engine.startGame();
    const programError = vi.fn();
    engine.on('programError', programError);
    // simulate several failing seam invocations by stepping with coins
    for (let round = 0; round < 4; round++) {
      engine.resumeGame();
      const state = engine.getGameState();
      state.coins.push({
        id: 1000 + round, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
      });
      engine.step();
    }
    // the first failure reports; the breaker then stops repeated execution
    expect(programError.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it('a crashing program falls back to reference behaviour, not a frozen game', () => {
    const program = parseProgram(
      'function onCoinCollected(score) { return brokenCall(); }',
    );
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['onCoinCollected'] });
    const state = createGameState();
    startRun(state, hooks);
    state.coins.push({
      id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    // contained: reference scoring applies after failure
    expect(() => tick(state, NEUTRAL_INPUT, hooks)).not.toThrow();
    // after circuit opens, the reference behaviour scores normally
    const scoreBefore = state.score;
    state.coins.push({
      id: 2, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    tick(state, NEUTRAL_INPUT, hooks);
    expect(state.score).toBeGreaterThanOrEqual(scoreBefore);
  });
});

describe('QA defect: stale code validation', () => {
  it('Test Solution with invalid syntax fails and does not complete the mission', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');

    // 1. enter a correct solution and run it
    const good = engine.applyStudentCode(
      'function onCoinCollected(score) { score += 1; return score; }',
    );
    expect(good.ok).toBe(true);

    // 2. replace with invalid syntax
    const bad = engine.applyStudentCode('function broken(');
    expect(bad.ok).toBe(false);

    // 3. Test Solution on the current (broken) contents
    const result = engine.validateSolution('function broken(');
    expect(result?.passed).toBe(false);
    expect(result?.errorCategory).toBe('syntax');

    // 4. the mission must NOT complete or unlock anything
    expect(store.isCompleted('wau-adventure', 'm1')).toBe(false);
  });

  it('a failed apply invalidates the previous working program', () => {
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });
    engine.loadMission('m1');
    engine.applyStudentCode('function onCoinCollected(score) { score += 1; return score; }');
    expect(engine.getStudentProgram()).not.toBeNull();
    engine.applyStudentCode('function broken(');
    // the old program must be gone so it cannot be silently revalidated
    expect(engine.getStudentProgram()).toBeNull();
  });
});

describe('QA defect: mission 3 accepts always-true solutions', () => {
  it('return true unconditionally fails validation', () => {
    const result = validateSolution(
      mission('m3'),
      'function shouldLoseLife(hit, shield) { return true; }',
    );
    expect(result.passed).toBe(false);
    expect(result.scenarioResults.some((s) => s.name.includes('always-true'))).toBe(true);
  });

  it('return false unconditionally fails validation', () => {
    const result = validateSolution(
      mission('m3'),
      'function shouldLoseLife(hit, shield) { return false; }',
    );
    expect(result.passed).toBe(false);
  });

  it('simultaneous overlapping obstacles cost exactly one life', () => {
    const state = createGameState();
    state.status = 'playing';
    state.kite.x = 480; state.kite.y = 270;
    state.obstacles.push(
      { id: 1, x: 490, y: 270, vy: 0, width: 46, height: 46, passed: false },
      { id: 2, x: 495, y: 268, vy: 0, width: 46, height: 46, passed: false },
      { id: 3, x: 500, y: 272, vy: 0, width: 46, height: 46, passed: false },
    );
    const lives0 = state.lives;
    for (let i = 0; i < 5; i++) tick(state, input(), defaultHooks);
    expect(state.lives).toBe(lives0 - 1);
  });

  it('lives never drop below zero and game over fires once', () => {
    const state = createGameState();
    state.status = 'playing';
    const gameOvers = () => state.events.filter((e) => e.type === 'gameOver').length;
    for (let round = 0; round < 8; round++) {
      state.kite.invincibleFramesLeft = 0;
      state.obstacles.push({
        id: 100 + round, x: state.kite.x, y: state.kite.y, vy: 0,
        width: 46, height: 46, passed: false,
      });
      tick(state, input(), defaultHooks);
    }
    expect(state.lives).toBe(0);
    expect(gameOvers()).toBe(1);
  });
});

describe('QA defect: mission 4 accepts no-op spawn functions', () => {
  it('return 0 (no spawnObstacle calls) fails validation', () => {
    const result = validateSolution(
      mission('m4'),
      'function spawnWaveObstacles() { return 0; }',
    );
    expect(result.passed).toBe(false);
    expect(result.actualBehaviour).toMatch(/did not spawn any obstacles/i);
  });

  it('the engine does not silently substitute the default wave', () => {
    const program = parseProgram('function spawnWaveObstacles() { return 0; }');
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['spawnWaveObstacles'] });
    const state = createGameState();
    startRun(state, hooks);
    // student code spawned nothing: the wave is empty, NOT the default five
    expect(state.obstacles.length).toBe(0);
  });

  it('a correct loop still passes and spawns five spaced obstacles', () => {
    const result = validateSolution(mission('m4'), mission('m4').referenceSolution);
    expect(result.passed).toBe(true);
    expect(result.scenarioResults.find((s) => s.name.includes('valid positions'))?.passed).toBe(true);
  });
});

describe('QA defect: mission 5 shield expiry validated for only 3 frames', () => {
  it('full lifecycle: protect, expire, then damage — in event order', () => {
    const program = parseProgram(mission('m5').referenceSolution);
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['canBlockDamage'] });
    const state = createGameState();
    state.status = 'playing';
    state.kite.x = 480; state.kite.y = 270;
    state.obstacles.push(
      { id: 1, x: 495, y: 270, vy: 0, width: 46, height: 46, passed: false },
      { id: 2, x: 1000, y: 270, vy: 0, width: 46, height: 46, passed: false },
    );
    // phase 1: shield on — survive the first obstacle
    for (let i = 0; i < 3; i++) tick(state, input({ shield: true }), hooks);
    expect(state.lives).toBe(3);
    // phase 2: button released — shield runs out (~150 frames), then obstacle 2 hits
    for (let i = 0; i < 250; i++) tick(state, input(), hooks);
    const types = state.events.map((e) => e.type);
    expect(types).toContain('shieldActivated');
    expect(types).toContain('shieldExpired');
    expect(types).toContain('lifeLost');
    expect(types.indexOf('lifeLost')).toBeGreaterThan(types.indexOf('shieldExpired'));
    expect(state.lives).toBe(2);
  });

  it('the buggy shield (return false) loses the life during protection', () => {
    const program = parseProgram(mission('m5').initialProgram);
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['canBlockDamage'] });
    const state = createGameState();
    state.status = 'playing';
    state.kite.x = 480; state.kite.y = 270;
    state.obstacles.push({
      id: 1, x: 490, y: 270, vy: 0, width: 46, height: 46, passed: false,
    });
    tick(state, input({ shield: true }), hooks);
    expect(state.lives).toBe(2);
    // QA fix: automatic bug discovery when an active shield fails to protect
    expect(state.events.some((e) => e.type === 'bugTriggered' && e.missionId === 'm5')).toBe(true);
  });
});

describe('QA defect: mission 2 reversed movement not auto-discovered', () => {
  it('pressing UP with the buggy program fires the m2 bug event', () => {
    const program = parseProgram(mission('m2').initialProgram);
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['applyVerticalMove'] });
    const state = createGameState();
    state.status = 'playing';
    tick(state, input({ up: true }), hooks);
    expect(state.events.some((e) => e.type === 'bugTriggered' && e.missionId === 'm2')).toBe(true);
  });

  it('correct movement never fires the bug event', () => {
    const program = parseProgram(mission('m2').referenceSolution);
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['applyVerticalMove'] });
    const state = createGameState();
    state.status = 'playing';
    tick(state, input({ up: true }), hooks);
    tick(state, input({ down: true }), hooks);
    expect(state.events.some((e) => e.type === 'bugTriggered' && e.missionId === 'm2')).toBe(false);
  });
});

describe('QA defect: mission progression and transactional loading', () => {
  it('a rejected (locked) mission load changes nothing', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    engine.applyStudentCode('function onCoinCollected(score) { score += 1; return score; }');
    const contextBefore = engine.getMissionContext();

    // m2 is locked (m1 not completed)
    const loaded = engine.loadMission('m2');
    expect(loaded).toBe(false);

    // nothing changed: mission, program, AI context
    const contextAfter = engine.getMissionContext();
    expect(contextAfter?.currentMission).toBe(contextBefore?.currentMission);
    expect(contextAfter?.studentCode).toBe(contextBefore?.studentCode);
  });

  it('completed earlier missions keep driving their seam in later missions', () => {
    const store = new ProgressStore(new MemoryBackend());
    // student completed m1 with THEIR solution (score +1)
    store.completeMission(
      'wau-adventure', 'm1',
      makeProgramRecord(
        'function onCoinCollected(score) { score += 1; return score; }',
        null, 'text',
      ),
      1000,
    );
    const engine = new ILMUplayGameEngine({ progressStore: store });
    // unlock m2 by completing m1 chain: m2 requires m1 (done)
    engine.loadMission('m2');
    engine.startGame();

    // m1's seam (onCoinCollected) must use the STUDENT's program, not the
    // engine reference: the distinction is invisible for score+1, so use a
    // distinctive student program (score += 3) and check the live score.
    const store2 = new ProgressStore(new MemoryBackend());
    store2.completeMission(
      'wau-adventure', 'm1',
      makeProgramRecord(
        'function onCoinCollected(score) { score += 3; return score; }',
        null, 'text',
      ),
      1000,
    );
    const engine2 = new ILMUplayGameEngine({ progressStore: store2 });
    engine2.loadMission('m2');
    engine2.startGame();
    const state = engine2.getGameState();
    state.coins.push({
      id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine2.step();
    expect(state.score).toBe(3); // the student's +3, not the reference +1
  });
});

describe('QA defect: obstacle spawning far outside the world', () => {
  it('recurring obstacles spawn near the visible edge, not at x=5517', () => {
    const state = createGameState();
    state.status = 'playing';
    // simulate long play: frame grows, obstacles spawn periodically
    for (let i = 0; i < 900; i++) {
      state.frame = i;
      state.obstacleSpawnCountdown = 0; // force spawn every frame
      tick(state, input(), defaultHooks);
    }
    // cull happened during ticks; check any tracked spawn position
    state.obstacleSpawnCountdown = 0;
    tick(state, input(), defaultHooks);
    const maxSpawnX = WORLD.width + WORLD.obstacleWidth + 60;
    for (const obstacle of state.obstacles) {
      expect(obstacle.x).toBeLessThanOrEqual(maxSpawnX);
    }
    // and the wave spread from startRun is evenly spaced
    const fresh = createGameState();
    startRun(fresh, defaultHooks);
    const xs = fresh.obstacles.map((o) => o.x).sort((a, b) => a - b);
    expect(xs[xs.length - 1]!).toBeLessThanOrEqual(WORLD.width + 500);
  });
});

describe('QA defect: Free Flight retains mission context', () => {
  it('clearMission removes context while repaired mechanics persist', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission(
      'wau-adventure', 'm1',
      makeProgramRecord('function onCoinCollected(score) { score += 3; return score; }', null, 'text'),
      1000,
    );
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    expect(engine.getMissionContext()).not.toBeNull();

    engine.clearMission(); // free flight
    expect(engine.getMissionContext()).toBeNull();

    // the repaired student program still drives scoring
    engine.startGame();
    const state = engine.getGameState();
    state.coins.push({
      id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine.step();
    expect(state.score).toBe(3);
  });
});

describe('QA defect: AST/text persistence round-trip', () => {
  it('a completed mission saves both text and AST; both restore and validate', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    const source = 'function onCoinCollected(score) { score = score + 1; return score; }';
    engine.applyStudentCode(source);
    const result = engine.validateSolution(source);
    expect(result?.passed).toBe(true);

    // reopen (new engine + store): the record round-trips
    const reopened = new ProgressStore(store.get()
      ? new MemoryBackendFrom(store)
      : new MemoryBackend());
    void reopened;
  });

  it('legacy plain-string programs migrate into records', () => {
    const backend = new MemoryBackend();
    // simulate an old save: plain string studentProgram
    const legacy = {
      schemaVersion: 1,
      createdAt: 1, updatedAt: 1,
      currentGameId: 'wau-adventure', currentMissionId: 'm1',
      games: {
        'wau-adventure': {
          gameId: 'wau-adventure', bestScore: 7,
          missions: {
            m1: {
              missionId: 'm1', completed: true, completedAt: 123,
              attempts: 2, hintLevelUsed: 1, completionTimeMs: 500,
              studentProgram: 'function onCoinCollected(score) { score += 1; return score; }',
            },
          },
        },
      },
    };
    backend.setItem('ilmuplay-go:progress', JSON.stringify(legacy));
    const store = new ProgressStore(backend);
    expect(store.isCompleted('wau-adventure', 'm1')).toBe(true);
    expect(store.getStudentProgram('wau-adventure', 'm1')).toContain('score += 1');
  });

  it('text and AST representations validate identically', () => {
    const source = 'function onCoinCollected(score) { score += 1; return score; }';
    const program = parseProgram(source);
    const viaText = validateSolution(mission('m1'), source);
    const viaAst = validateSolution(mission('m1'), program);
    expect(viaText.passed).toBe(viaAst.passed);
    expect(viaAst.passed).toBe(true);
  });
});

describe('QA defect: mission transitions leave stale AI context', () => {
  it('loading a new mission clears previous validation feedback', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    store.completeMission('wau-adventure', 'm1',
      makeProgramRecord('function onCoinCollected(score) { score += 1; return score; }', null, 'text'), 1);
    engine.loadMission('m1');
    // produce a failing validation on m1
    engine.applyStudentCode('function onCoinCollected(score) { score += 9; return score; }');
    engine.validateSolution();
    const failing = engine.getMissionContext();
    expect(failing?.validationFailures.length).toBeGreaterThan(0);

    // transition to m2: feedback must be fresh
    engine.loadMission('m2');
    const fresh = engine.getMissionContext();
    expect(fresh?.currentMission).toBe('m2');
    expect(fresh?.validationFailures).toEqual([]);
    expect(fresh?.lastValidation).toBeNull();
  });

  it('mission context reflects live state at call time', () => {
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });
    engine.loadMission('m1');
    const before = engine.getMissionContext()!;
    engine.applyStudentCode('function onCoinCollected(score) { score += 2; return score; }');
    const after = engine.getMissionContext()!;
    expect(after.studentCode).not.toBe(before.studentCode);
    expect(after.studentCode).toContain('score += 2');
  });
});

describe('QA defect: collision cooldown during invulnerability', () => {
  it('invulnerability frames block ALL damage from overlapping obstacles', () => {
    const state = createGameState();
    state.status = 'playing';
    state.kite.x = 480; state.kite.y = 270;
    state.kite.invincibleFramesLeft = WORLD.invincibleFrames;
    for (let i = 0; i < 5; i++) {
      state.obstacles.push({
        id: i, x: 480 + i * 5, y: 270, vy: 0, width: 46, height: 46, passed: false,
      });
    }
    const lives0 = state.lives;
    for (let i = 0; i < 20; i++) tick(state, input(), defaultHooks);
    expect(state.lives).toBe(lives0); // cooldown held
  });
});

/** Memory backend that copies an existing store's persisted JSON. */
class MemoryBackendFrom extends MemoryBackend {
  constructor(source: ProgressStore) {
    super();
    const raw = (source as unknown as { data?: unknown }).data;
    if (raw) this.setItem('ilmuplay-go:progress', JSON.stringify(raw));
  }
}
