import type { ProblemAnalysis, SolutionStep } from '../types';

const ANALYSES: ProblemAnalysis[] = [
  {
    problemText: 'A quadratic equation: x squared minus 4x plus 3 equals 0',
    latexForm: 'x^2 - 4x + 3 = 0',
    problemType: 'quadratic_equation',
    diagramDescription: null,
    gradeLevel: 'middle_school',
  },
  {
    problemText: 'A fraction addition problem: one half plus one third',
    latexForm: '\\frac{1}{2} + \\frac{1}{3}',
    problemType: 'fraction_addition',
    diagramDescription: null,
    gradeLevel: 'elementary',
  },
  {
    problemText: 'Find the area of a right triangle with base 6 and height 8',
    latexForm: 'A = \\frac{1}{2} \\times 6 \\times 8',
    problemType: 'geometry',
    diagramDescription:
      'A right triangle with the base labeled 6 and the height labeled 8. The right angle is at the bottom left corner.',
    gradeLevel: 'middle_school',
  },
];

let analysisIndex = 0;

export function getMockAnalysis(): ProblemAnalysis {
  const result = ANALYSES[analysisIndex % ANALYSES.length];
  analysisIndex++;
  return result;
}

export function getMockSteps(): SolutionStep[] {
  return [
    {
      spoken: 'I need to factor the quadratic',
      latex: 'x^2 - 4x + 3 = (x-1)(x-3)',
      readable: 'Factor: x squared minus 4x plus 3 equals the quantity x minus 1, times the quantity x minus 3',
    },
    {
      spoken: 'Set each factor to zero',
      latex: 'x - 1 = 0 \\text{ or } x - 3 = 0',
      readable: 'Set each factor equal to zero: x minus 1 equals 0, or x minus 3 equals 0',
    },
    {
      spoken: 'Solve for x',
      latex: 'x = 1 \\text{ or } x = 3',
      readable: 'Solving gives: x equals 1, or x equals 3',
    },
  ];
}

export function resetMockAnalysisIndex(): void {
  analysisIndex = 0;
}
