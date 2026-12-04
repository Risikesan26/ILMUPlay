/**
 * Bridge between the student program (AST) and the core game engine.
 *
 * A mission exposes exactly one function name as its "seam". The student's
 * program is executed through the bounded interpreter at that seam, so the
 * corrected code genuinely drives gameplay — there is no answer-string
 * matching and no separate hidden "fixed" game.
 *
 * Safety contract (QA fix): student code is untrusted. Every seam call is
 * wrapped so interpreter errors (including InfiniteLoopError) NEVER
 * propagate into the game loop. On failure the hook:
 *   1. reports the error through an onProgramError callback (the engine
 *      pauses gameplay and shows a child-friendly message),
 *   2. falls back to the correct reference behaviour for that seam so the
 *      game state stays valid, and
 *   3. trips a circuit breaker after repeated failures so a permanently
 *      broken program stops being re-executed every frame.
 */

import { Program } from '../runtime/ast';
import { Interpreter, RuntimeValue, RuntimeObject, RuntimeError } from '../runtime/interpreter';
import {
  GameState,
  GameProgramHooks,
  InputState,
  Obstacle,
  WORLD,
  defaultHooks,
} from '../core/engine';

const WORLD_WIDTH = WORLD.width;
const OBSTACLE_WIDTH = WORLD.obstacleWidth;
const OBSTACLE_HEIGHT = WORLD.obstacleHeight;

export interface ProgramHooksConfig {
  /** Function the engine will call for the mission's seam, e.g. "onCoinCollected". */
  missionSeamFunctions: string[];
  baseHooks?: GameProgramHooks;
}

/** Called when student code fails during live gameplay. */
export type ProgramErrorListener = (error: {
  fnName: string;
  message: string;
  isLoop: boolean;
}) => void;

const MAX_SEAM_FAILURES = 3;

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
 * falls back to the correct engine reference behaviour. Interpreter errors
 * are contained: they are reported to `onProgramError` and the reference
 * behaviour keeps the game running.
 */
export function createProgramHooks(
  program: Program,
  config: ProgramHooksConfig,
  onProgramError?: ProgramErrorListener,
): GameProgramHooks {
  const hooks: GameProgramHooks = { ...(config.baseHooks ?? defaultHooks) };
  const failureCounts = new Map<string, number>();

  /** Run a student call; throws are contained and reported. */
  const safeCall = (
    fnName: string,
    run: () => RuntimeValue,
  ): { ok: boolean; value: RuntimeValue } => {
    const failures = failureCounts.get(fnName) ?? 0;
    if (failures >= MAX_SEAM_FAILURES) {
      // circuit open: stop executing this broken function every frame
      return { ok: false, value: null };
    }
    try {
      return { ok: true, value: run() };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isLoop = error instanceof Error && error.name === 'InfiniteLoopError';
      failureCounts.set(fnName, failures + 1);
      if (failures === 0) {
        // surface only the first failure of each function — not every frame
        onProgramError?.({ fnName, message, isLoop });
      }
      return { ok: false, value: null };
    }
  };

  for (const fnName of config.missionSeamFunctions) {
    const seam = SEAMS[fnName];
    if (!seam) continue;
    const studentFn = program.functions.find((fn) => fn.name === fnName);
    if (!studentFn) continue; // fall back to reference behaviour

    const booleanAnswer = (args: boolean[]): boolean => {
      const value = invokeStudent(new Interpreter(program), fnName, studentFn.params.length, {
        args,
      });
      if (typeof value !== 'boolean') throw new RuntimeError('Return true or false for this decision.');
      return value;
    };
    const original = defaultHooks[seam] as unknown as (...args: unknown[]) => unknown;
    const paramCount = studentFn.params.length;
    const interpreter = () => new Interpreter(program);

    if (seam === 'onCoinCollected') {
      (hooks.onCoinCollected as unknown as (state: GameState, coin: unknown) => number) = (
        state: GameState,
        coin: unknown,
      ) => {
        // Contract: onCoinCollected(score) returns the new total score.
        const call = safeCall(fnName, () => {
          const score = invokeStudent(interpreter(), fnName, paramCount, { args: [state.score] });
          if (typeof score !== 'number' || !Number.isSafeInteger(score) || score < 0) {
            throw new RuntimeError('Return a whole number of points, zero or higher.');
          }
          return score;
        });
        if (call.ok && typeof call.value === 'number') return call.value;
        return original(state, coin) as number;
      };
    }

    if (seam === 'applyVerticalMove') {
      (hooks.applyVerticalMove as unknown as (state: GameState, input: InputState, speed: number) => number) = (
        state: GameState,
        input: InputState,
        speed: number,
      ) => {
        const interp = interpreter();
        // the kite object is shared by reference: student "kite.y -= speed"
        // writes are visible on it after the call
        const kiteRef: RuntimeObject = { x: state.kite.x, y: state.kite.y };
        interp.expose('kite', kiteRef);
        const call = safeCall(fnName, () => {
          const returned = invokeStudent(interp, fnName, paramCount, { input, speed });
          const newY = kiteRef.y;
          const moved = newY !== state.kite.y;
          if (returned !== null && typeof returned !== 'number') {
            throw new RuntimeError('Return a number for movement, or change kite.y.');
          }
          if (typeof newY !== 'number' || !Number.isFinite(newY)) {
            throw new RuntimeError('The kite position must be a finite number.');
          }
          const delta = typeof returned === 'number' && returned !== 0
            ? returned : moved ? newY - state.kite.y : 0;
          if (!Number.isFinite(delta) || Math.abs(delta) > WORLD.height) {
            throw new RuntimeError('The movement amount is outside the playable range.');
          }
          return delta;
        });
        if (call.ok && typeof call.value === 'number') return call.value;
        return original(state, input, speed) as number;
      };
    }

    if (seam === 'shouldLoseLife') {
      (hooks.shouldLoseLife as unknown as (state: GameState, isColliding: boolean, shielded: boolean) => boolean) = (
        state: GameState,
        isColliding: boolean,
        shielded: boolean,
      ) => {
        const call = safeCall(fnName, () => booleanAnswer([isColliding, shielded]));
        if (call.ok && typeof call.value === 'boolean') return call.value;
        return original(state, isColliding, shielded) as boolean;
      };
    }

    if (seam === 'spawnWaveObstacles') {
      (hooks.spawnWaveObstacles as unknown as (state: GameState, count: number) => Obstacle[]) = (
        state: GameState,
        count: number,
      ) => {
        // students call spawnObstacle(i) in a loop; we collect the calls
        const spawned: { index: number }[] = [];
        const interp = interpreter();
        interp.registerCommand('spawnObstacle', (args) => {
          spawned.push({ index: args[0] as number });
        });
        const call = safeCall(fnName, () =>
          invokeStudent(interp, fnName, paramCount, { args: [count] }),
        );
        const reference = original(state, count) as Obstacle[];
        if (!call.ok) return reference;
        // QA fix: an empty spawn list means the student's code did not
        // actually create obstacles (e.g. "return 0;") — never silently
        // substitute the default wave, or validation would false-pass.
        if (spawned.length === 0) return [];
        const obstacles: Obstacle[] = [];
        const referenceCopy = [...reference];
        for (const item of spawned) {
          const template = referenceCopy.shift();
          if (template) {
            obstacles.push({ ...template, id: state.nextObstacleId++ });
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
        const call = safeCall(fnName, () => booleanAnswer([shieldActive]));
        if (call.ok && typeof call.value === 'boolean') return call.value;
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

function makeExtraObstacle(state: GameState, index: number): Obstacle {
  const margin = 60;
  // QA fix: consistent 90px horizontal spacing, matching the engine's
  // opening wave layout, so student-spawned obstacles never bunch up.
  return {
    id: state.nextObstacleId++,
    x: WORLD_WIDTH + OBSTACLE_WIDTH + 8 + index * 90,
    y: margin + ((index * 97) % (540 - 2 * margin)),
    vy: ((index % 2) === 0 ? 1 : -1) * (0.6 + state.difficulty * 0.1),
    width: OBSTACLE_WIDTH,
    height: OBSTACLE_HEIGHT,
    passed: false,
  };
}
