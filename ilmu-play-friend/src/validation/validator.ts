/**
 * Mission validation engine.
 *
 * Runs each mission's declarative scenarios against a fresh headless copy of
 * the core engine wired to the STUDENT's program — the same code path the
 * live game uses. Validation is behavioural: any code that produces the
 * expected result passes, whether written as "score += 1" or
 * "score = score + 1".
 */

import { Program, isProgram } from '../runtime/ast';
import { parseProgram } from '../runtime/parser';
import { RuntimeError } from '../runtime/interpreter';
import {
  createGameState,
  startRun,
  tick,
  WORLD,
  InputState,
  NEUTRAL_INPUT,
  defaultHooks,
} from '../core/engine';
import { createProgramHooks } from '../core/programHooks';
import { Mission, ValidationScenario } from '../missions/missions';
import { runSeamCall } from './scenarioArgs';
import {
  ScenarioResult,
  ValidationResult,
  ErrorCategory,
} from './validatorTypes';
import { GameEvent } from '../core/engine';

export type { ScenarioResult, ValidationResult, ErrorCategory };
export { runRegressionCheck };

/** Compile source text into a Program (throws ParseError on bad syntax). */
export function compileStudentCode(source: string): Program {
  return parseProgram(source);
}

/**
 * Execute one scenario against the student program.
 */
function runScenario(
  scenario: ValidationScenario,
  program: Program | null,
  mission: Mission,
): ScenarioResult {
  // pure function-call scenario
  if (scenario.input.callFunction) {
    return runSeamCall(scenario, program, mission);
  }

  const run = scenario.input.run;
  if (!run) {
    return {
      name: scenario.name,
      description: scenario.description,
      passed: false,
      expected: JSON.stringify(scenario.expect),
      actual: 'The scenario has no runnable steps defined.',
      errorCategory: 'wrong-behaviour',
    };
  }

  // Hooks: student program for the mission seam, engine reference elsewhere.
  // QA fix: the same error containment used in live gameplay applies during
  // validation — but we record the error so the scenario fails with the
  // correct category instead of silently falling back to reference behaviour
  // (which would false-pass broken student code).
  let programError: { message: string; isLoop: boolean } | null = null as
    | { message: string; isLoop: boolean }
    | null;
  const hooks = program
    ? createProgramHooks(
        program,
        { missionSeamFunctions: [mission.seamFunction] },
        (error) => {
          if (!programError) programError = { message: error.message, isLoop: error.isLoop };
        },
      )
    : defaultHooks;

  const state = createGameState();

  if (run.startRun) {
    startRun(state, hooks);
  } else {
    state.status = 'playing';
  }

  if (run.moveKiteTo) {
    state.kite.x = run.moveKiteTo.x;
    state.kite.y = run.moveKiteTo.y;
  }
  if (run.placeCoins) {
    for (const c of run.placeCoins) {
      state.coins.push({
        id: state.nextCoinId++,
        x: c.x, y: c.y, collected: false, spin: 0,
      });
    }
  }
  if (run.placeObstacles) {
    for (const o of run.placeObstacles) {
      state.obstacles.push({
        id: state.nextObstacleId++,
        x: o.x, y: o.y,
        vy: o.vy ?? 0,
        width: WORLD.obstacleWidth,
        height: WORLD.obstacleHeight,
        passed: false,
      });
    }
  }

  const scoreBefore = state.score;
  const livesBefore = state.lives;

  // Multi-phase runs change the held input between stretches of frames.
  const phases = run.phases ?? [
    { input: run.input, frames: run.frames ?? 0 },
  ];
  const totalFrames = phases.reduce((sum, p) => sum + p.frames, 0);
  try {
    for (const phase of phases) {
      const phaseInput: InputState = { ...NEUTRAL_INPUT, ...phase.input };
      for (let i = 0; i < phase.frames; i++) {
        tick(state, phaseInput, hooks);
      }
    }
  } catch (error) {
    if (error instanceof RuntimeError) {
      return {
        name: scenario.name,
        description: scenario.description,
        passed: false,
        expected: 'the game runs your code without an error',
        actual: error.message,
        errorCategory:
          error.name === 'InfiniteLoopError' ? 'infinite-loop' : 'runtime',
      };
    }
    throw error;
  }
  const frames = totalFrames;

  const expect = scenario.expect;
  const problems: string[] = [];
  const notes: string[] = [];

  // student code that crashed during the scenario fails it immediately with
  // the precise error category (never a silent reference-behaviour pass)
  if (programError) {
    return {
      name: scenario.name,
      description: scenario.description,
      passed: false,
      expected: 'the game runs your code without an error',
      actual: programError.message,
      errorCategory: programError.isLoop ? 'infinite-loop' : 'runtime',
    };
  }

  if (expect.scoreDelta !== undefined) {
    const delta = state.score - scoreBefore;
    if (delta !== expect.scoreDelta) {
      problems.push(`the score changed by ${delta}, expected ${expect.scoreDelta}`);
    } else {
      notes.push(`score ${delta >= 0 ? '+' : ''}${delta}`);
    }
  }
  if (expect.livesDelta !== undefined) {
    const delta = state.lives - livesBefore;
    if (delta !== expect.livesDelta) {
      problems.push(`lives changed by ${delta}, expected ${expect.livesDelta}`);
    } else {
      notes.push(`lives ${delta >= 0 ? '+' : ''}${delta}`);
    }
  }
  if (expect.obstacleCount !== undefined) {
    const count = state.obstacles.length;
    if (count !== expect.obstacleCount) {
      problems.push(`${count} obstacle(s) appeared, expected ${expect.obstacleCount}`);
    } else {
      notes.push(`${count} obstacles`);
    }
  }
  if (expect.obstaclesInBounds) {
    const offscreen = state.obstacles.filter(
      (o) => o.x < -o.width || o.x > WORLD.width * 2 || o.y < 0 || o.y > WORLD.height,
    );
    if (offscreen.length > 0) {
      problems.push(`${offscreen.length} obstacle(s) spawned outside the play area`);
    } else {
      notes.push('all obstacles in bounds');
    }
  }
  if (expect.obstacleSpacing !== undefined) {
    const sorted = [...state.obstacles].sort((a, b) => a.x - b.x);
    let minGap = Infinity;
    for (let i = 1; i < sorted.length; i++) {
      // spacing between consecutive obstacle left edges (the engine's
      // opening-wave layout uses a 90px left-edge grid)
      const gap = sorted[i]!.x - sorted[i - 1]!.x;
      minGap = Math.min(minGap, gap);
    }
    if (minGap < expect.obstacleSpacing) {
      problems.push(`obstacles are only ${Math.round(minGap)}px apart, expected at least ${expect.obstacleSpacing}px`);
    } else {
      notes.push(`spacing ok (${Math.round(minGap)}px)`);
    }
  }
  if (expect.studentMustSpawn) {
    // QA fix: the student's program must actually create obstacles. An empty
    // wave means their function never called spawnObstacle — the engine no
    // longer substitutes the default wave (false-pass eliminated).
    if (state.obstacles.length === 0) {
      problems.push('your code did not spawn any obstacles — call spawnObstacle(i) inside the loop');
    } else {
      notes.push('your code spawned the wave');
    }
  }
  if (expect.events) {
    const types = state.events.map((event) => event.type);
    for (const wanted of expect.events) {
      if (!types.includes(wanted as GameEvent['type'])) problems.push(`"${wanted}" did not happen`);
    }
  }
  if (expect.notEvents) {
    const types = state.events.map((event) => event.type);
    for (const unwanted of expect.notEvents) {
      if (types.includes(unwanted as GameEvent['type'])) problems.push(`"${unwanted}" happened but should not have`);
    }
  }
  if (expect.lifeLostAfterShieldExpiry) {
    // ordered check: lifeLost must come AFTER shieldExpired in the event log
    const types = state.events.map((event) => event.type);
    const expiryIndex = types.indexOf('shieldExpired');
    const lifeLostIndex = types.indexOf('lifeLost');
    if (expiryIndex === -1) {
      problems.push('the shield never expired during the scenario');
    } else if (lifeLostIndex === -1) {
      problems.push('no life was lost after the shield expired');
    } else if (lifeLostIndex < expiryIndex) {
      problems.push('a life was lost while the shield was still active');
    } else {
      notes.push('damage only after expiry');
    }
  }
  if (expect.kiteYDeltaSign !== undefined && frames === 0) {
    problems.push('the scenario needs frames to move the kite');
  }
  if (frames > 0) {
    const half = WORLD.kiteSize / 2;
    if (
      state.kite.y < half - 1 || state.kite.y > WORLD.height - half + 1 ||
      state.kite.x < half - 1
    ) {
      problems.push('the kite left the playable area');
    }
  }

  return {
    name: scenario.name,
    description: scenario.description,
    passed: problems.length === 0,
    expected: scenarioSummary(expect),
    actual: problems.length ? problems.join('; ') : notes.join(', ') || 'behaviour matched',
    errorCategory: problems.length ? 'wrong-behaviour' : undefined,
  };
}

function scenarioSummary(expect: ValidationScenario['expect']): string {
  const parts: string[] = [];  if (expect.scoreDelta !== undefined) parts.push(`score +${expect.scoreDelta}`);
  if (expect.livesDelta !== undefined) parts.push(`lives ${expect.livesDelta}`);
  if (expect.obstacleCount !== undefined) parts.push(`${expect.obstacleCount} obstacles`);
  if (expect.returns !== undefined) parts.push(`returns ${JSON.stringify(expect.returns)}`);
  if (expect.kiteYDeltaSign) parts.push(`kite moves ${expect.kiteYDeltaSign === '-' ? 'up' : expect.kiteYDeltaSign === '+' ? 'down' : 'nowhere'}`);
  if (expect.events) parts.push(`sees ${expect.events.join(', ')}`);
  if (expect.notEvents) parts.push(`never sees ${expect.notEvents.join(', ')}`);
  return parts.join(', ') || 'the game behaves normally';
}

/**
 * Validate a student's code against a mission.
 * Accepts either source text or a pre-parsed Program.
 */
export function validateSolution(
  mission: Mission,
  studentCode: string | Program,
): ValidationResult {
  let program: Program;
  if (typeof studentCode === 'string') {
    try {
      program = compileStudentCode(studentCode);
    } catch (error) {
      return syntaxFailure(mission, error);
    }
  } else if (isProgram(studentCode)) {
    program = studentCode;
  } else {
    return syntaxFailure(mission, new Error('The block program is incomplete or invalid.'));
  }

  if (!program.functions.some((fn) => fn.name === mission.seamFunction)) {
    return {
      missionId: mission.missionId,
      passed: false,
      passedTests: 0,
      totalTests: mission.validationScenarios.length,
      expectedBehaviour: mission.expectedBehaviour,
      actualBehaviour: `The program does not define "${mission.seamFunction}".`,
      errorCategory: 'missing-function',
      feedback: `Your program needs a function called "${mission.seamFunction}" — keep that name so the game can find it.`,
      scenarioResults: [],
    };
  }

  const results: ScenarioResult[] = [];
  try {
    for (const scenario of mission.validationScenarios) {
      results.push(runScenario(scenario, program, mission));
    }
  } catch (error) {
    if (error instanceof RuntimeError) {
      return runtimeFailure(mission, error, results);
    }
    throw error;
  }

  const passedTests = results.filter((r) => r.passed).length;
  const passed = passedTests === results.length && results.length > 0;
  const failed = results.filter((r) => !r.passed);

  // an infinite loop dominates other failures: it is the thing to fix first
  const loopFailure = results.find((r) => r.errorCategory === 'infinite-loop');
  const errorCategory: ErrorCategory | undefined = passed
    ? undefined
    : loopFailure
      ? 'infinite-loop'
      : failed.some((r) => r.errorCategory === 'runtime')
        ? 'runtime'
        : 'wrong-behaviour';

  return {
    missionId: mission.missionId,
    passed,
    passedTests,
    totalTests: results.length,
    expectedBehaviour: mission.expectedBehaviour,
    actualBehaviour: passed
      ? 'All behaviours match the expected result.'
      : failed.map((f) => f.actual).join('; '),
    errorCategory,
    feedback: passed
      ? `Great debugging! ${mission.title} is complete.`
      : childFeedback(failed),
    scenarioResults: results,
  };
}

function childFeedback(failed: ScenarioResult[]): string {
  const first = failed[0];
  if (!first) return 'Not quite yet — try again!';
  return `Almost! In "${first.name}", ${first.actual}. Read the expected behaviour and the hints for help.`;
}

function syntaxFailure(mission: Mission, error: unknown): ValidationResult {
  const message = error instanceof Error ? error.message : String(error);
  return {
    missionId: mission.missionId,
    passed: false,
    passedTests: 0,
    totalTests: mission.validationScenarios.length,
    expectedBehaviour: mission.expectedBehaviour,
    actualBehaviour: message,
    errorCategory: 'syntax',
    feedback: `Your code has a spelling or grammar issue: ${message}`,
    scenarioResults: [],
  };
}

function runtimeFailure(
  mission: Mission,
  error: RuntimeError,
  results: ScenarioResult[],
): ValidationResult {
  return {
    missionId: mission.missionId,
    passed: false,
    passedTests: results.filter((r) => r.passed).length,
    totalTests: mission.validationScenarios.length,
    expectedBehaviour: mission.expectedBehaviour,
    actualBehaviour: error.message,
    errorCategory: error.name === 'InfiniteLoopError' ? 'infinite-loop' : 'runtime',
    feedback: `While running your code: ${error.message}`,
    scenarioResults: results,
  };
}

/**
 * Regression suite: run every mission's scenarios against the reference
 * solutions to prove correct mechanics behave correctly in isolation.
 */
function runRegressionCheck(missions: Mission[]): ScenarioResult[] {  const results: ScenarioResult[] = [];
  for (const mission of missions) {
    const program = compileStudentCode(mission.referenceSolution);
    for (const scenario of mission.validationScenarios) {
      const result = runScenario(scenario, program, mission);
      results.push({ ...result, name: `${mission.missionId}: ${scenario.name}` });
    }
  }
  return results;
}
