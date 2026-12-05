import { describe, it, expect, vi } from 'vitest';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { ProgressStore, MemoryBackend } from '../src/storage/progress';
import { MockHintProvider } from '../src/integrations/mockHintProvider';
import { MISSIONS } from '../src/missions/missions';

const engineWithProgress = () =>
  new ILMUplayGameEngine({ progressStore: new ProgressStore(new MemoryBackend()) });

describe('ILMUplayGameEngine facade', () => {
  it('loads the game and lists missions', () => {
    const engine = new ILMUplayGameEngine();
    expect(engine.loadGame('wau-adventure')).toBe(true);
    expect(engine.loadGame('some-other-game')).toBe(false);
    expect(engine.listMissions()).toHaveLength(5);
  });

  it('locks missions until prerequisites are completed', () => {
    const engine = engineWithProgress();
    expect(engine.loadMission('m1')).toBe(true);
    expect(engine.loadMission('m2')).toBe(false); // locked
  });

  it('emits typed events: start, score, life lost, game over', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission('wau-adventure', 'm1', {
      version: 1,
      format: 'text',
      text: 'function applyVerticalMove(up, down, speed) { let dy = 0; if (up) { dy = -speed; } if (down) { dy = speed; } return dy; }',
      ast: null,
    }, 100);
    const engine = new ILMUplayGameEngine({ progressStore: store });
    const started = vi.fn();
    const scoreChanged = vi.fn();
    const lifeLost = vi.fn();
    engine.on('gameStarted', started);
    engine.on('scoreChanged', scoreChanged);
    engine.on('lifeLost', lifeLost);
    engine.on('gameOver', vi.fn());

    engine.loadMission('m2');
    // fixed code so scoring works (the default program is intentionally buggy)
    engine.applyStudentCode('function onCoinCollected(score) { score += 1; return score; }');
    engine.startGame();

    const state = engine.getGameState();
    state.coins.push({ id: 1, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    engine.step();
    expect(scoreChanged).toHaveBeenCalled();

    engine.setInput({});
    expect(started).toHaveBeenCalled();
    expect(lifeLost).not.toHaveBeenCalled();
  });

  it('bugDiscovered fires when the buggy program moves the wrong way on m1', () => {
    const engine = engineWithProgress();
    const bug = vi.fn();
    engine.on('bugDiscovered', bug);
    engine.loadMission('m1'); // buggy program by default
    engine.startGame();
    engine.setInput({ up: true });
    engine.step();
    expect(bug).toHaveBeenCalledWith(
      expect.objectContaining({ missionId: 'm1', reason: expect.stringContaining('UP') }),
    );
  });

  it('applyStudentCode + validateSolution completes the mission and saves progress', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    const completed = vi.fn();
    engine.on('missionCompleted', completed);

    engine.loadMission('m1');
    engine.startGame();

    const apply = engine.applyStudentCode(`
      function applyVerticalMove(up, down, speed) {
        let dy = 0;
        if (up) { dy = -speed; }
        if (down) { dy = speed; }
        return dy;
      }
    `);
    expect(apply.ok).toBe(true);

    const result = engine.validateSolution();
    expect(result?.passed).toBe(true);
    expect(completed).toHaveBeenCalled();
    expect(store.isCompleted('wau-adventure', 'm1')).toBe(true);
  });

  it('applyStudentCode reports syntax errors; the broken draft becomes the current code', () => {
    const engine = engineWithProgress();
    engine.loadMission('m1');
    engine.startGame();
    const apply = engine.applyStudentCode('function broken( {');
    expect(apply.ok).toBe(false);
    expect(apply.error).toBeTruthy();
    // QA fix (stale validation API): the failed draft is now the CURRENT
    // code — validateSolution() will fail with a syntax error rather than
    // silently re-validating the mission's original program
    expect(engine.getStudentCode()).toBe('function broken( {');
    const result = engine.validateSolution();
    expect(result?.passed).toBe(false);
    expect(result?.errorCategory).toBe('syntax');
  });

  it('applyProgram accepts a pre-parsed program (Blockly path)', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission('wau-adventure', 'm1', {
      version: 1,
      format: 'text',
      text: 'function applyVerticalMove(up, down, speed) { let dy = 0; if (up) { dy = -speed; } if (down) { dy = speed; } return dy; }',
      ast: null,
    }, 100);
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m2');
    const program = {
      kind: 'Program' as const,
      functions: [
        {
          kind: 'FunctionDef' as const,
          name: 'onCoinCollected',
          params: ['score'],
          body: [
            {
              kind: 'Assign' as const,
              target: { kind: 'Ident' as const, name: 'score' },
              op: '+=' as const,
              value: { kind: 'Num' as const, value: 1 },
            },
            {
              kind: 'Return' as const,
              value: { kind: 'Ident' as const, name: 'score' },
            },
          ],
        },
      ],
    };
    expect(engine.applyProgram(program)).toBe(true);
    const result = engine.validateSolution();
    expect(result?.passed).toBe(true);
  });

  it('getMissionContext exposes the AI tutor payload', () => {
    const engine = engineWithProgress();
    engine.loadMission('m1');
    const context = engine.getMissionContext();
    expect(context).not.toBeNull();
    expect(context!.currentGame).toBe('wau-adventure');
    expect(context!.currentMission).toBe('m1');
    expect(context!.programmingConcept).toContain('movement');
    expect(context!.studentCode).toContain('applyVerticalMove');
    expect(context!.expectedBehaviour).toBeTruthy();
  });

  it('uncompleted missions stay buggy so only solved mechanics work', () => {
    const store = new ProgressStore(new MemoryBackend());
    const engine = new ILMUplayGameEngine({ progressStore: store });
    engine.loadMission('m1');
    // Fix m1 (movement), leave m2 (score), m3 (collision), m4 (wave), m5 (shield) unsolved.
    engine.applyStudentCode(
      'function applyVerticalMove(up, down, speed) { let dy = 0; if (up) { dy = -speed; } if (down) { dy = speed; } return dy; }',
    );
    expect(engine.validateSolution()?.passed).toBe(true);

    engine.startGame();
    const state = engine.getGameState();
    // m4 (unsolved): only 1 obstacle spawned
    expect(state.obstacles).toHaveLength(1);
    // m1 (solved): UP moves kite up
    const y0 = state.kite.y;
    engine.setInput({ up: true });
    engine.step();
    expect(state.kite.y).toBeLessThan(y0);
    // m2 (unsolved): collecting a coin keeps score at 0
    state.coins.push({ id: 99, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    engine.step();
    expect(state.score).toBe(0);
  });

  it('pause and resume work; step is ignored while paused', () => {
    const engine = engineWithProgress();
    engine.loadMission('m1');
    engine.startGame();
    engine.pauseGame();
    const frame = engine.getGameState().frame;
    engine.step();
    expect(engine.getGameState().frame).toBe(frame);
    engine.resumeGame();
    engine.step();
    expect(engine.getGameState().frame).toBeGreaterThan(frame);
  });

  it('destroyGame removes listeners', () => {
    const engine = new ILMUplayGameEngine();
    const listener = vi.fn();
    engine.on('gameStarted', listener);
    engine.destroyGame();
    engine.startGame();
    // the destroyed engine is a fresh state; the old listener is gone
    expect(listener).not.toHaveBeenCalled();
  });

  it('getGameState exposes a live reference for rendering', () => {
    const engine = engineWithProgress();
    engine.loadMission('m1');
    engine.startGame();
    const state = engine.getGameState();
    expect(state.status).toBe('playing');
    expect(state.kite.x).toBeGreaterThan(0);
  });
});

describe('MockHintProvider (temporary, clearly labelled)', () => {
  it('returns predefined hints per mission and level', async () => {
    const engine = engineWithProgress();
    engine.loadMission('m1');
    const context = engine.getMissionContext()!;
    const provider = new MockHintProvider();
    const hint1 = await provider.getHint({ missionContext: context, level: 1 });
    expect(hint1.source).toBe('mock');
    expect(hint1.text).toContain('y = 0');
    const hint3 = await provider.getHint({ missionContext: context, level: 3 });
    expect(hint3.text).toContain('-speed');
  });

  it('all five missions have three hint levels', () => {
    for (const mission of MISSIONS) {
      expect(mission.hints.map((h) => h.level)).toEqual([1, 2, 3]);
    }
  });
});
