/** Shared types for the validation module (avoids import cycles). */

export type ScenarioResult = {
  name: string;
  description: string;
  passed: boolean;
  expected: string;
  actual: string;
  errorCategory?: ErrorCategory;
};

export type ErrorCategory =
  | 'syntax'
  | 'runtime'
  | 'infinite-loop'
  | 'missing-function'
  | 'wrong-behaviour';

export type ValidationResult = {
  missionId: string;
  passed: boolean;
  passedTests: number;
  totalTests: number;
  expectedBehaviour: string;
  actualBehaviour: string;
  errorCategory?: ErrorCategory;
  feedback: string;
  scenarioResults: ScenarioResult[];
};
