/**
 * Bridge between the student program (AST) and the core game engine.
 *
 * A mission exposes exactly one function name as its "seam". The student's
 * program is executed through the bounded interpreter at that seam, so the
 * corrected code genuinely drives gameplay — there is no answer-string
 * matching and no separate hidden "fixed" game.
 *
 * Argument adaptation: the engine calls hooks with rich arguments (state,
 * input objects), while student functions declare simple parameters. We
 * adapt the call to whatever signature the student wrote, so a
 * 0-parameter `onCoinCollected()` and a 2-parameter variant both work.
 */

import { Program } from '../runtime/ast';
import { Interpreter, RuntimeValue, RuntimeObject } from '../runtime/interpreter';
import {
  GameState,
  GameProgramHooks,
  InputState,
  defaultHooks,
} from '../core/engine';

export interface ProgramHooksConfig {
  /** Function the engine will call for the mission's seam, e.g. "onCoinCollected". */
  missionSeamFunctions: string[];
}

const SEAMS: Record<string, keyof GameProgramHooks> = {
  onCoinCollected: 'onCoinCollected',
  applyVerticalMove: 'applyVerticalMove',
  shouldLoseLife: 'shouldLoseLife',
  spawnWaveObstacles: 'spawnWaveObstacles',
  canBlockDamage: 'canBlockDamage',
};

/**
 * Build a GameProgramHooks object where each named seam function is executed
 * from the student's program; any seam the student's program doesn't define
 * falls back to the correct engine reference behaviour.
 */
export function createProgramHooks(
  program: Program,
  config: ProgramHooksConfig,
): GameProgramHooks {
  const hooks: GameProgramHooks = { ...defaultHooks };

  for (const fnName of config.missionSeamFunctions) {
    const seam = SEAMS[fnName];
    if (!seam) continue;
    const studentFn = program.functions.find((fn) => fn.name === fnName);
    if (!studentFn) continue; // fall back to reference behaviour

    const original = defaultHooks[seam] as unknown as (...args: unknown[]) => unknown;

    if (seam === 'onCoinCollected') {
      (hooks.onCoinCollected as unknown as (state: GameState, coin: unknown) => number) = (
        state: GameState,
        coin: unknown,
      ) => {
        const interp = new Interpreter(program);
        // Contract: onCoinCollected(score) returns the new total score.
        const result = invokeStudent(interp, fnName, studentFn.params.length, {
          args: [state.score],
        });
        if (typeof result === 'number') return result;
        return original(state, coin) as number;
      };
    }

    if (seam === 'applyVerticalMove') {
      (hooks.applyVerticalMove as unknown as (state: GameState, input: InputState, speed: number) => number) = (
        state: GameState,
        input: InputState,
        speed: number,
      ) => {
        const interp = new Interpreter(program);
        // the kite object is shared by reference: student "kite.y -= speed"
        // writes are visible on it after the call
        const kiteRef: RuntimeObject = { x: state.kite.x, y: state.kite.y };
        interp.expose('kite', kiteRef);
        const result = invokeStudent(interp, fnName, studentFn.params.length, {
          input,
          speed,
        });
        // dy from the return value, or from direct kite.y movement
        if (typeof result === 'number' && result !== 0) return result;
        const newY = kiteRef.y;
        if (typeof newY === 'number') return newY - state.kite.y;
        return original(state, input, speed) as number;
      };
    }

    if (seam === 'shouldLoseLife') {
      (hooks.shouldLoseLife as unknown as (state: GameState, isColliding: boolean, shielded: boolean) => boolean) = (
        state: GameState,
        isColliding: boolean,
        shielded: boolean,
      ) => {
        const interp = new Interpreter(program);
        const result = invokeStudent(interp, fnName, studentFn.params.length, {
          args: [isColliding, shielded],
        });
        if (typeof result === 'boolean') return result;
        return original(state, isColliding, shielded) as boolean;
      };
    }

    if (seam === 'spawnWaveObstacles') {
      (hooks.spawnWaveObstacles as unknown as (state: GameState, count: number) => import('../core/engine').Obstacle[]) = (
        state: GameState,
        count: number,
      ) => {
        // students call spawnObstacle(i) in a loop; we collect the calls
        const spawned: { index: number }[] = [];
        const interp = new Interpreter(program);
        interp.registerCommand('spawnObstacle', (args) => {
          spawned.push({ index: args[0] as number });
        });
        invokeStudent(interp, fnName, studentFn.params.length, { args: [count] });
        const reference = original(state, count) as import('../core/engine').Obstacle[];
        if (spawned.length === 0) return reference;
        // engine spawns the obstacles the student asked for, in order
        const obstacles: import('../core/engine').Obstacle[] = [];
        const referenceCopy = [...reference];
        for (const item of spawned) {
          const template = referenceCopy.shift();
          if (template) {
            obstacles.push({
              ...template,
              id: state.nextObstacleId++,
            });
          } else {
            obstacles.push(makeExtraObstacle(state, item.index));
          }
        }
        return obstacles;
      };
    }

    if (seam === 'canBlockDamage') {
      (hooks.canBlockDamage as unknown as (state: GameState, shieldActive: boolean) => boolean) = (
        state: GameState,
        shieldActive: boolean,
      ) => {
        const interp = new Interpreter(program);
        const result = invokeStudent(interp, fnName, studentFn.params.length, {
          args: [shieldActive],
        });
        if (typeof result === 'boolean') return result;
        return original(state, shieldActive) as boolean;
      };
    }
  }

  return hooks;
}

/**
 * Call the student function, tolerating signature mismatches:
 * - 0 params: call with no arguments
 * - otherwise: pass as many of the logical args as the signature accepts
 */
function invokeStudent(
  interp: Interpreter,
  fnName: string,
  paramCount: number,
  context: {
    args?: (number | string | boolean)[];
    state?: GameState;
    coin?: unknown;
    input?: InputState;
    speed?: number;
  },
): RuntimeValue {
  let args: RuntimeValue[] = [];
  if (paramCount === 0) {
    args = [];
  } else if (context.args !== undefined) {
    args = context.args.slice(0, paramCount) as RuntimeValue[];
    while (args.length < paramCount) args.push(null);
  } else if (context.input !== undefined) {
    // applyVerticalMove-style: (up, down, speed)
    const logical = [context.input.up, context.input.down, context.speed ?? 5] as RuntimeValue[];
    args = logical.slice(0, paramCount);
    while (args.length < paramCount) args.push(null);
  }
  return interp.call(fnName, args);
}

function makeExtraObstacle(state: GameState, index: number): import('../core/engine').Obstacle {
  const margin = 60;
  return {
    id: state.nextObstacleId++,
    x: 1020 + index * 90,
    y: margin + ((index * 97) % (540 - 2 * margin)),
    vy: ((index % 2) === 0 ? 1 : -1) * (0.6 + state.difficulty * 0.1),
    width: 46,
    height: 46,
    passed: false,
  };
}
