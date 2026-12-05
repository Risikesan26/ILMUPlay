import { describe, expect, it, vi } from 'vitest';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { MISSIONS } from '../src/missions/missions';
import { parseProgram } from '../src/runtime/parser';
import { serializeProgram } from '../src/runtime/ast';
import { MemoryBackend, ProgressStore, makeProgramRecord } from '../src/storage/progress';
import { validateSolution } from '../src/validation/validator';

const [movement, score, , , shield] = MISSIONS;
const gameId = 'wau-adventure';

describe('final audit grading and editor regressions', () => {
  it.each([
    [score!, 'function onCoinCollected(score) { return false; }'],
    [shield!, 'function canBlockDamage(active) { return 0; }'],
    [movement!, 'function applyVerticalMove(up, down, speed) { if (up) { return -speed; } return speed; }'],
    [movement!, 'function applyVerticalMove(up, down, speed) { if (up) { return -5000; } if (down) { return 5000; } return 0; }'],
    [movement!, 'function applyVerticalMove(up, down, speed) { if (up) { return -5; } if (down) { return 5; } return 0; }'],
  ])('rejects behavior that previously passed for $title', (mission, source) => {
    expect(validateSolution(mission, source).passed).toBe(false);
  });

  it('still accepts equivalent movement expressed as a position update', () => {
    const source = 'function applyVerticalMove(up, down, speed) { if (up) { kite.y -= speed; } else if (down) { kite.y += speed; } return 0; }';
    expect(validateSolution(movement!, source).passed).toBe(true);
  });

  it('keeps playback usable and blocks completion after a malformed structured submission', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission(gameId, 'm1', makeProgramRecord(movement!.referenceSolution, null, 'text'), 1);
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m2');
    expect(engine.applyProgram(parseProgram(score!.referenceSolution))).toBe(true);
    expect(engine.validateSolution()?.passed).toBe(true);
    const completed = vi.fn();
    engine.on('missionCompleted', completed);

    for (const malformed of ['broken', '{"kind":"Program","functions":[null]}',
      '{"kind":"Program","functions":[{"kind":"FunctionDef","name":"onCoinCollected","params":[],"body":[{"kind":"Return"}]}]}']) {
      expect(engine.applyProgram(malformed)).toBe(false);
      expect(engine.getStudentProgram()).toBeNull();
      expect(engine.validateSolution()?.errorCategory).toBe('syntax');
    }
    expect(completed).not.toHaveBeenCalled();
    engine.startGame();
    const state = engine.getGameState();
    state.coins.push({ id: 101, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    engine.step();
    expect(state.score).toBe(1);
  });

  it('keeps an earlier AST hook active when moving to M3 and Free Flight', () => {
    const backend = new MemoryBackend();
    const store = new ProgressStore(backend);
    store.completeMission(gameId, 'm1', makeProgramRecord(movement!.referenceSolution, null, 'text'), 1);
    // Different output distinguishes the stored hook from the built-in +1.
    const ast = parseProgram('function onCoinCollected(score) { return score + 3; }');
    store.completeMission(gameId, 'm2', makeProgramRecord(null, serializeProgram(ast), 'ast'), 1);
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(backend) });
    expect(engine.loadMission('m3')).toBe(true);
    for (const freeFlight of [false, true]) {
      if (freeFlight) engine.clearMission();
      engine.resetGame();
      const state = engine.getGameState();
      state.coins.push({ id: 101, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
      engine.step();
      expect(state.score).toBe(3);
    }
  });

  it('rejects overflowing literals and contains arithmetic overflow during gameplay', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission(gameId, 'm1', makeProgramRecord(movement!.referenceSolution, null, 'text'), 1);
    const engine = new ILMUplayGameEngine({ progressStore: store });
    const invalid = '9'.repeat(400);
    expect(engine.loadMission('m2')).toBe(true);
    expect(engine.applyStudentCode(`function onCoinCollected(score) { return ${invalid}; }`).ok).toBe(false);

    const large = '9'.repeat(160);
    expect(engine.applyStudentCode(`function onCoinCollected(score) { return ${large} * ${large}; }`).ok).toBe(true);
    const reported = vi.fn();
    engine.on('programError', reported);
    engine.startGame();
    const state = engine.getGameState();
    state.coins.push({ id: 101, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    engine.step();
    expect(state.score).toBe(1);
    expect(reported).toHaveBeenCalledTimes(1);
    expect(engine.validateSolution()?.passed).toBe(false);
  });

  it('supports nested counters, standalone postfix statements and outer assignments', () => {
    const source = 'function onCoinCollected(score) { for (let i=0; i<2; i++) { for (let j=0; j<2; j++) { score += 0; } } score++; return score; }';
    expect(validateSolution(score!, source).passed).toBe(true);
  });

  it('reports source position and an understandable name expectation', () => {
    const invalid = validateSolution(score!, 'function broken(');
    expect(invalid.errorCategory).toBe('syntax');
    expect(invalid.actualBehaviour).toMatch(/Line 1, column \d+.*function or variable name/);
  });
});
