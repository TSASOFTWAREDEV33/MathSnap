// Converts LaTeX/math notation to plain spoken English for TTS.
const REPLACEMENTS: Array<[RegExp, string]> = [
  // Fractions before exponents (order matters)
  [/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2'],
  // Exponents
  [/\^2/g, ' squared'],
  [/\^3/g, ' cubed'],
  [/\^4/g, ' to the fourth power'],
  [/\^\{(\d+)\}/g, ' to the power of $1'],
  [/\^(\d+)/g, ' to the power of $1'],
  // Roots
  [/\\sqrt\{([^}]+)\}/g, 'the square root of $1'],
  [/\\sqrt/g, 'square root'],
  // Greek letters
  [/\\alpha/g, 'alpha'],
  [/\\beta/g, 'beta'],
  [/\\gamma/g, 'gamma'],
  [/\\delta/g, 'delta'],
  [/\\theta/g, 'theta'],
  [/\\pi/g, 'pi'],
  [/\\sigma/g, 'sigma'],
  // Operators
  [/\\pm/g, ' plus or minus '],
  [/\\times/g, ' times '],
  [/\\div/g, ' divided by '],
  [/\\cdot/g, ' times '],
  [/\\leq/g, ' less than or equal to '],
  [/\\geq/g, ' greater than or equal to '],
  [/\\neq/g, ' not equal to '],
  [/\\approx/g, ' approximately '],
  [/\\infty/g, ' infinity '],
  [/\\in/g, ' is in '],
  [/\\to/g, ' approaches '],
  // Text blocks
  [/\\text\{([^}]+)\}/g, '$1'],
  [/\\mathrm\{([^}]+)\}/g, '$1'],
  // Cleanup LaTeX syntax
  [/[{}\\]/g, ''],
  [/\s{2,}/g, ' '],
];

export function formatMathForSpeech(text: string): string {
  let result = text;
  for (const [pattern, replacement] of REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }
  return result.trim();
}
