/**
 * Helpers for pure "call function with args" validation scenarios,
 * e.g. Mission 5's canBlockDamage(shieldActive).
 */

import { Program } from '../runtime/ast';
import { Interpreter, RuntimeValue, RuntimeError } from '../runtime/interpreter';
import { Mission, ValidationScenario } from '../missions/missions';
import { ScenarioResult } from './validatorTypes';

/**
 * Evaluate a pure seam function with given arguments and compare with the
 * expected return value. Supports direction checks via kite-y-delta sign.
 */
export function runSeamCall(
  scenario: ValidationScenario,
  program: Program | null,
  mission: Mission,
): ScenarioResult {
  const fnName = scenario.input.callFunction ?? mission.seamFunction;
  const expect = scenario.expect;

  if (!program || !program.functions.some((fn) => fn.name === fnName)) {
    return {
      name: scenario.name,
      description: scenario.description,
      passed: false,
      expected: JSON.stringify(expect),
      actual: `"${fnName}" is not defined in the program.`,
      errorCategory: 'missing-function',
    };
  }

  let interpreter: Interpreter;
  try {
    interpreter = new Interpreter(program);
  } catch {
    return {
      name: scenario.name,
      description: scenario.description,
      passed: false,
      expected: JSON.stringify(expect),
      actual: 'The program could not be started.',
      errorCategory: 'runtime',
    };
  }

  // Mission 2 style: function returns dy directly, or mutates kite.y.
  const args = (scenario.input.args ?? []) as RuntimeValue[];
  if (mission.seamFunction === 'applyVerticalMove') {
    const kite: { [key: string]: RuntimeValue } = { y: 270 };
    interpreter.expose('kite', kite);
    let returned: RuntimeValue;
    try {
      returned = interpreter.call(fnName, args);
    } catch (error) {
      return seamCallError(scenario, error);
    }
    if (returned !== null && typeof returned !== 'number') {
      return seamCallError(scenario, new RuntimeError('Return a number for movement, or change kite.y.'));
    }
    const newY = kite.y;
    if (typeof newY !== 'number' || !Number.isFinite(newY)) {
      return seamCallError(scenario, new RuntimeError('The kite position must be a finite number.'));
    }
    const delta = typeof returned === 'number' && returned !== 0 ? returned : newY - 270;
    if (!Number.isFinite(delta)) {
      return seamCallError(scenario, new RuntimeError('The movement amount must be finite.'));
    }
    return checkYDirection(scenario, delta);
  }

  let returned: RuntimeValue;
  try {
    returned = interpreter.call(fnName, args);
  } catch (error) {
    return seamCallError(scenario, error);
  }

  if (expect.returns !== undefined) {
    const ok = returned === expect.returns;
    return {
      name: scenario.name,
      description: scenario.description,
      passed: ok,
      expected: `the function returns ${JSON.stringify(expect.returns)}`,
      actual: `it returned ${JSON.stringify(returned ?? null)}`,
      errorCategory: ok ? undefined : 'wrong-behaviour',
    };
  }

  if (expect.kiteYDeltaSign !== undefined) {
    // function returned a dy value
    const dy = typeof returned === 'number' ? returned : 0;
    return checkYDirection(scenario, dy);
  }

  return {
    name: scenario.name,
    description: scenario.description,
    passed: true,
    expected: JSON.stringify(expect),
    actual: `returned ${JSON.stringify(returned ?? null)}`,
  };
}

function checkYDirection(scenario: ValidationScenario, delta: number): ScenarioResult {
  const exact = scenario.expect.kiteYDelta;
  if (exact !== undefined) {
    const ok = delta === exact;
    return {
      name: scenario.name,
      description: scenario.description,
      passed: ok,
      expected: `the kite moves ${exact} vertically`,
      actual: `the kite moved ${delta} vertically`,
      errorCategory: ok ? undefined : 'wrong-behaviour',
    };
  }
  const want = scenario.expect.kiteYDeltaSign ?? '0';
  const got = delta < 0 ? '-' : delta > 0 ? '+' : '0';
  const ok = got === want;
  return {
    name: scenario.name,
    description: scenario.description,
    passed: ok,
    expected:
      want === '-'
        ? 'pressing UP makes the kite move up (a negative change in y)'
        : want === '+'
          ? 'pressing DOWN makes the kite move down (a positive change in y)'
          : 'the kite stays still',
    actual:
      got === '-'
        ? 'the kite moved up'
        : got === '+'
          ? 'the kite moved down'
          : 'the kite did not move',
    errorCategory: ok ? undefined : 'wrong-behaviour',
  };
}

function seamCallError(scenario: ValidationScenario, error: unknown): ScenarioResult {
  const message = error instanceof Error ? error.message : String(error);
  const category =
    error instanceof RuntimeError && error.name === 'InfiniteLoopError'
      ? 'infinite-loop'
      : 'runtime';
  return {
    name: scenario.name,
    description: scenario.description,
    passed: false,
    expected: 'the function runs without an error',
    actual: message,
    errorCategory: category,
  };
}
