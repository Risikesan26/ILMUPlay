import { describe, it, expect } from 'vitest';
import { MISSIONS } from '../src/missions/missions';
import { validateSolution, compileStudentCode } from '../src/validation/validator';

const mission = (id: string) => MISSIONS.find((m) => m.missionId === id)!;

describe('mission validation', () => {
  it('has five missions with unique ids and progressive unlocks', () => {
    expect(MISSIONS).toHaveLength(5);
    const ids = MISSIONS.map((m) => m.missionId);
    expect(new Set(ids).size).toBe(5);
    expect(mission('m2').unlockCondition.requiresMissionCompleted).toBe('m1');
    expect(mission('m3').unlockCondition.requiresMissionCompleted).toBe('m2');
    expect(mission('m4').unlockCondition.requiresMissionCompleted).toBe('m3');
    expect(mission('m5').unlockCondition.requiresMissionCompleted).toBe('m4');
  });

  it.each(MISSIONS.map((m) => [m.missionId, m]))(
    'mission %s: faulty program FAILS validation',
    (id, m) => {
      const result = validateSolution(m, m.initialProgram);
      expect(result.passed, `${id} faulty program unexpectedly passed`).toBe(false);
      expect(result.errorCategory).toBeDefined();
    },
  );

  it.each(MISSIONS.map((m) => [m.missionId, m]))(
    'mission %s: reference solution PASSES validation',
    (id, m) => {
      const result = validateSolution(m, m.referenceSolution);
      expect(result.passed, `${id} reference failed: ${result.actualBehaviour}`).toBe(true);
      expect(result.passedTests).toBe(result.totalTests);
    },
  );

  it('accepts alternative equivalent solutions (behaviour-based, not text match)', () => {
    // Mission 2: alternative spelling of the same fix
    const alt = `function onCoinCollected(score) {
      score = score + 1;
      return score;
    }`;
    expect(validateSolution(mission('m2'), alt).passed).toBe(true);

    // still one point per coin, not more
    const wrong = `function onCoinCollected(score) {
      score += 5;
      return score;
    }`;
    expect(validateSolution(mission('m2'), wrong).passed).toBe(false);
  });

  it('reports syntax errors with child-friendly messages', () => {
    const result = validateSolution(mission('m1'), 'function applyVerticalMove() { let = ; }');
    expect(result.errorCategory).toBe('syntax');
    expect(result.passed).toBe(false);
    expect(result.feedback).toMatch(/spelling|grammar/i);
  });

  it('reports missing mission functions', () => {
    const result = validateSolution(mission('m1'), 'function wrongName() { return 1; }');
    expect(result.errorCategory).toBe('missing-function');
  });

  it('reports infinite loops as a dedicated error category', () => {
    const result = validateSolution(
      mission('m1'),
      'function applyVerticalMove() { while (true) { } return 0; }',
    );
    expect(result.errorCategory).toBe('infinite-loop');
    expect(result.passed).toBe(false);
  });

  it('runtime errors in student code surface a friendly result', () => {
    const result = validateSolution(
      mission('m1'),
      'function applyVerticalMove() { return undefinedVariable; }',
    );
    expect(result.passed).toBe(false);
    expect(['runtime', 'wrong-behaviour']).toContain(result.errorCategory);
  });
});

describe('regression: repaired mechanics stay repaired', () => {
  it('the correct engine alone satisfies every mission expectation when the student code is right', () => {
    for (const m of MISSIONS) {
      const result = validateSolution(m, m.referenceSolution);
      expect(result.passedTests).toBe(result.totalTests);
    }
  });

  it('completing mission 5 leaves scoring and collisions intact (mission 5 suite covers them)', () => {
    const m5 = mission('m5');
    const result = validateSolution(m5, m5.referenceSolution);
    const regressionScenario = result.scenarioResults.find((s) =>
      s.name.includes('previous mechanics'),
    );
    expect(regressionScenario?.passed).toBe(true);
  });
});

describe('programHooks: student code drives the engine', () => {
  it('the buggy m2 program keeps the score flat in a live engine tick', async () => {
    const { createProgramHooks } = await import('../src/core/programHooks');
    const { createGameState, startRun, tick, NEUTRAL_INPUT } = await import('../src/core/engine');
    const program = compileStudentCode(mission('m2').initialProgram);
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['onCoinCollected'] });
    const state = createGameState();
    startRun(state, hooks);
    state.coins.push({ id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    tick(state, NEUTRAL_INPUT, hooks);
    expect(state.score).toBe(0);
    expect(state.events.some((e) => e.type === 'bugTriggered')).toBe(true);
  });

  it('the corrected m2 program raises the score in a live engine tick', async () => {
    const { createProgramHooks } = await import('../src/core/programHooks');
    const { createGameState, startRun, tick, NEUTRAL_INPUT } = await import('../src/core/engine');
    const program = compileStudentCode(mission('m2').referenceSolution);
    const hooks = createProgramHooks(program, { missionSeamFunctions: ['onCoinCollected'] });
    const state = createGameState();
    startRun(state, hooks);
    state.coins.push({ id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    tick(state, NEUTRAL_INPUT, hooks);
    expect(state.score).toBe(1);
  });
});
