/**
 * Bridge between the student program (AST) and the core game engine.
 *
 * A mission exposes exactly one function name as its "seam". The student's
 * program is executed through the bounded interpreter at that seam, so the
 * corrected code genuinely drives gameplay — there is no answer-string
 * matching and no separate hidden "fixed" game.
 */

import { Program } from '../runtime/ast';
import { Interpreter, RuntimeValue } from '../runtime/interpreter';
import {
  GameProgramHooks,
  defaultHooks,
} from '../core/engine';

export interface ProgramHooksConfig {
  /** Function the engine will call for the mission's seam, e.g. "onCoinCollected". */
  missionSeamFunctions: string[];
  /** Functions whose reference behaviour stays engine-side when the student
   * program doesn't define them (missions stay focused on one bug). */
}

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

  const wrap = (seam: keyof GameProgramHooks, fnName: string): void => {
    const original = defaultHooks[seam] as (...args: unknown[]) => unknown;
    (hooks[seam] as unknown as (...args: unknown[]) => unknown) = (
      ...args: unknown[]
    ) => {
      const interp = new Interpreter(program);
      const hasFn = program.functions.some((fn) => fn.name === fnName);
      if (!hasFn) {
        return original(...(args as Parameters<typeof original>));
      }
      const result = interp.call(fnName, args as RuntimeValue[]);
      return result === null ? original(...(args as Parameters<typeof original>)) : result;
    };
  };

  const seams: Record<string, keyof GameProgramHooks> = {
    onCoinCollected: 'onCoinCollected',
    applyVerticalMove: 'applyVerticalMove',
    shouldLoseLife: 'shouldLoseLife',
    spawnWaveObstacles: 'spawnWaveObstacles',
    canBlockDamage: 'canBlockDamage',
  };

  for (const fnName of config.missionSeamFunctions) {
    const seam = seams[fnName];
    if (seam) wrap(seam, fnName);
  }

  return hooks;
}
