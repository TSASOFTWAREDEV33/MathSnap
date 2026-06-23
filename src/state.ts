import type { ProblemAnalysis, SolutionStep } from './types';

// Simple global state to pass data between screens in this linear flow.
// Not persisted — cleared on app restart.
export const appState = {
  imageUri: null as string | null,
  problem: null as ProblemAnalysis | null,
  steps: [] as SolutionStep[],
};

export function setCapture(uri: string, problem: ProblemAnalysis): void {
  appState.imageUri = uri;
  appState.problem = problem;
  appState.steps = [];
}

export function setSteps(steps: SolutionStep[]): void {
  appState.steps = steps;
}

export function clearCapture(): void {
  appState.imageUri = null;
  appState.problem = null;
  appState.steps = [];
}
