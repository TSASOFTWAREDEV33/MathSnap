import Anthropic from '@anthropic-ai/sdk';
import * as FileSystem from 'expo-file-system/legacy';
import type { ProblemAnalysis, SolutionStep } from '../types';
import { getMockAnalysis, getMockSteps } from '../mocks/mockClaude';

const MOCK = process.env.EXPO_PUBLIC_MOCK_AI === 'true';

const client = new Anthropic({
  apiKey: process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY ?? '',
  dangerouslyAllowBrowser: true,
});

function parseJSON<T>(text: string): T {
  const cleaned = text.replace(/^```(?:json)?\s*/m, '').replace(/\s*```\s*$/m, '').trim();
  return JSON.parse(cleaned) as T;
}

export async function analyzeImage(imageUri: string): Promise<ProblemAnalysis> {
  if (MOCK) {
    await new Promise((r) => setTimeout(r, 1200));
    return getMockAnalysis();
  }

  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const mediaType = imageUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          {
            type: 'text',
            text: `You are a math accessibility assistant for visually impaired K-12 students.
Analyze this image and return ONLY valid JSON (no markdown, no code blocks):
{"problemText":"Natural language description readable aloud, e.g. A quadratic equation: x squared minus 4x plus 3 equals 0","latexForm":"x^2 - 4x + 3 = 0","problemType":"quadratic_equation","diagramDescription":null,"gradeLevel":"middle_school"}
Use plain spoken English for problemText — no math symbols.`,
          },
        ],
      },
    ],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}';
  return parseJSON<ProblemAnalysis>(text);
}

export async function formatStep(transcript: string, problemContext: string): Promise<SolutionStep> {
  if (MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    return { spoken: transcript, latex: `\\text{${transcript}}`, readable: transcript };
  }

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `Convert this spoken math step to formatted output for a K-12 student.
Student said: "${transcript}"
Problem context: "${problemContext}"
Return ONLY valid JSON (no markdown): {"latex":"...","readable":"plain English for TTS"}`,
      },
    ],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}';
  const parsed = parseJSON<{ latex: string; readable: string }>(text);
  return { spoken: transcript, latex: parsed.latex, readable: parsed.readable };
}

export async function autoSolve(problem: ProblemAnalysis): Promise<SolutionStep[]> {
  if (MOCK) {
    await new Promise((r) => setTimeout(r, 1500));
    return getMockSteps();
  }

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: `Solve this problem step by step for a K-12 student.
Problem: "${problem.problemText}" (${problem.latexForm})
Return ONLY valid JSON array (no markdown): [{"latex":"...","readable":"spoken English version of this step"}]
Keep each step short and speakable. Maximum 8 steps.`,
      },
    ],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '[]';
  const parsed = parseJSON<Array<{ latex: string; readable: string }>>(text);
  return parsed.map((s, i) => ({
    spoken: `Step ${i + 1}: ${s.readable}`,
    latex: s.latex,
    readable: s.readable,
  }));
}
