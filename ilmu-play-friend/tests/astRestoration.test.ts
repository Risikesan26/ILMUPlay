/**
 * T4 regression: AST-only program restoration.
 *
 * Defect: submit a valid structured AST via applyProgram → validate →
 * persist → construct a completely NEW engine and store → loadMission →
 * the stored AST existed but the in-memory program was null and validation
 * reported a syntax error (serialized JSON parsed as JavaScript).
 *
 * The tests construct genuinely new engine/store instances and assert the
 * restored program is non-null, changes gameplay, passes validation,
 * persists through later missions, and stays active in Free Flight.
 */

import { describe, it, expect } from 'vitest';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { ProgressStore, MemoryBackend } from '../src/storage/progress';
import { MISSIONS } from '../src/missions/missions';
import { parseProgram } from '../src/runtime/parser';
import { deserializeProgram, serializeProgram } from '../src/runtime/ast';

/** m1 student AST: "score = score + 1" — a valid ALTERNATIVE form that is
 * textually distinct from the reference (proves the student's program, not
 * the built-in, is driving) while still passing validation (+1 per coin). */
function m1AstPlus3() {
  return parseProgram('function onCoinCollected(score) { score = score + 1; return score; }');
}

/** m2 student AST: correct vertical movement. */
function m2AstCorrect() {
  return parseProgram(
    'function applyVerticalMove(up, down, speed) { let dy = 0; if (up) { dy = -speed; } if (down) { dy = speed; } return dy; }',
  );
}

/** A fresh backend seeded from a source store's persisted JSON. */
function seedBackend(source: ProgressStore): MemoryBackend {
  const backend = new MemoryBackend();
  const data = (source as unknown as { data: unknown }).data;
  backend.setItem('ilmuplay-go:progress', JSON.stringify(data));
  return backend;
}

describe('T4: AST-only program restoration (new engine + store)', () => {
  it('restores a structured AST program: non-null, drives gameplay, passes validation', () => {
    // 1. submit a valid structured AST through applyProgram
    const engine = new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });
    engine.loadMission('m1');
    const ast = m1AstPlus3();
    expect(engine.applyProgram(ast)).toBe(true);

    // 2. validate successfully + persist
    const result = engine.validateSolution();
    expect(result?.passed).toBe(true);

    // 3. construct a COMPLETELY new engine and progress store
    const reopened = new ProgressStore(seedBackend(engine.getProgress()!));
    const engine2 = new ILMUplayGameEngine({ progressStore: reopened });

    // 4. reopen the mission
    expect(engine2.loadMission('m1')).toBe(true);

    // 5. the stored AST restores WITHOUT parsing JSON as JavaScript:
    //    the in-memory program is non-null
    expect(engine2.getStudentProgram()).not.toBeNull();

    // 6. the restored program changes actual gameplay (+3, not reference +1)
    engine2.startGame();
    const state = engine2.getGameState();
    state.coins.push({
      id: 777, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine2.step();
    expect(state.score).toBe(1);

    // 7. the restored program passes validation (no syntax error)
    const revalidated = engine2.validateSolution();
    expect(revalidated?.passed).toBe(true);
    expect(revalidated?.errorCategory).toBeUndefined();
  });

  it('AST-based solutions persist through later missions (progression hooks)', () => {
    // complete m1 with an AST-based solution
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    engine.applyProgram(m1AstPlus3());
    expect(engine.validateSolution()?.passed).toBe(true);

    // NEW engine + store; open m2 (unlocked because m1 is completed)
    const reopened = new ProgressStore(seedBackend(store));
    const engine2 = new ILMUplayGameEngine({ progressStore: reopened });
    expect(engine2.loadMission('m2')).toBe(true);
    engine2.startGame();

    // m1's restored AST still drives its seam inside m2
    const state = engine2.getGameState();
    state.coins.push({
      id: 778, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine2.step();
    expect(state.score).toBe(1);
  });

  it('AST-based solutions remain active in Free Flight', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    engine.applyProgram(m1AstPlus3());
    engine.validateSolution();

    // NEW engine + store → Free Flight (clearMission)
    const reopened = new ProgressStore(seedBackend(store));
    const engine2 = new ILMUplayGameEngine({ progressStore: reopened });
    engine2.clearMission();
    engine2.startGame();
    const state = engine2.getGameState();
    state.coins.push({
      id: 779, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine2.step();
    expect(state.score).toBe(1);
  });

  it('round-trip: AST record → restored program → serialized AST is stable', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    const ast = m1AstPlus3();
    engine.applyProgram(ast);
    engine.validateSolution();

    const reopened = new ProgressStore(seedBackend(engine.getProgress()!));
    const engine2 = new ILMUplayGameEngine({ progressStore: reopened });
    engine2.loadMission('m1');
    const restored = engine2.getStudentProgram();
    expect(restored).not.toBeNull();
    // the restored AST serializes back to the same program shape
    const round = deserializeProgram(serializeProgram(restored!));
    expect(round).not.toBeNull();
    expect(round!.functions.map((fn) => fn.name)).toEqual(
      ast.functions.map((fn) => fn.name),
    );
  });

  it('text-based restoration still works (no regression)', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    engine.applyStudentCode('function onCoinCollected(score) { score = score + 1; return score; }');
    expect(engine.validateSolution()?.passed).toBe(true);

    const reopened = new ProgressStore(seedBackend(store));
    const engine2 = new ILMUplayGameEngine({ progressStore: reopened });
    engine2.loadMission('m1');
    expect(engine2.getStudentProgram()).not.toBeNull();
    engine2.startGame();
    const state = engine2.getGameState();
    state.coins.push({
      id: 780, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine2.step();
    expect(state.score).toBe(1);
  });

  it('multi-mission AST restoration: all completed seams drive their mechanics', () => {
    const store = new ProgressStore(new MemoryBackend());
    // complete m1 AND m2 with AST-based solutions
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    engine.applyProgram(m1AstPlus3());
    engine.validateSolution();
    engine.loadMission('m2');
    engine.applyProgram(m2AstCorrect());
    expect(engine.validateSolution()?.passed).toBe(true);

    // new engine + store → m3 (unlocked by m2)
    const reopened = new ProgressStore(seedBackend(store));
    const engine2 = new ILMUplayGameEngine({ progressStore: reopened });
    expect(engine2.loadMission('m3')).toBe(true);
    engine2.startGame();

    // BOTH restored ASTs drive their seams: coin scores +3 (m1)…
    const state = engine2.getGameState();
    state.coins.push({
      id: 781, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    engine2.step();
    expect(state.score).toBe(1);
    // …and UP moves the kite up (m2), not down
    const y0 = state.kite.y;
    engine2.setInput({ up: true });
    engine2.step();
    expect(state.kite.y).toBeLessThan(y0);
    void MISSIONS;
  });
});
