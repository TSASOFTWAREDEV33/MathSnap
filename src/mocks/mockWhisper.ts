const TRANSCRIPTS = [
  "I'll use factoring to solve this quadratic equation",
  "Set x minus 1 equal to zero and x minus 3 equal to zero",
  "Solving for x gives x equals 1 or x equals 3",
  "To find the common denominator I need 6",
  "One half plus one third equals three sixths plus two sixths equals five sixths",
  "new problem",
  "I'm done",
  "read back my work",
  "export as PDF",
  "share",
];

let index = 0;

export function getMockTranscript(): string {
  const result = TRANSCRIPTS[index % TRANSCRIPTS.length];
  index++;
  return result;
}

export function resetMockIndex(): void {
  index = 0;
}
