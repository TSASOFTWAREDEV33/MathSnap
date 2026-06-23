import type { KnownCommand, ParsedCommand } from '../types';

interface Mapping {
  command: KnownCommand;
  phrases: string[];
}

const GLOBAL: Mapping[] = [
  { command: 'help', phrases: ['help', 'what can i say', 'options', 'commands', 'what do i say'] },
  { command: 'go_home', phrases: ['go home', 'home', 'main menu', 'start menu'] },
  { command: 'go_back', phrases: ['go back', 'back', 'cancel', 'never mind', 'nevermind'] },
  { command: 'read_again', phrases: ['read again', 'repeat', 'say again', 'what was that', 'read it again'] },
  { command: 'start_over', phrases: ['start over', 'restart', 'begin again', 'clear everything'] },
];

const SCREEN: Record<string, Mapping[]> = {
  home: [
    { command: 'new_problem', phrases: ['new problem', 'start problem', 'new', 'problem', 'start'] },
    { command: 'open_camera', phrases: ['open camera', 'camera', 'take photo', 'photograph', 'take a picture'] },
    { command: 'upload_file', phrases: ['upload', 'upload file', 'choose file', 'open file', 'from files'] },
    { command: 'my_solutions', phrases: ['my solutions', 'history', 'saved', 'solutions', 'my work'] },
    { command: 'settings', phrases: ['settings', 'preferences'] },
  ],
  capture: [
    { command: 'upload_file', phrases: ['upload', 'choose file', 'from files', 'gallery', 'files'] },
    { command: 'retry', phrases: ['try again', 'retry', 'retake', 'redo'] },
  ],
  reading: [
    { command: 'solve_for_me', phrases: ['solve it', 'solve for me', 'you solve it', 'show the answer', 'solve this'] },
    { command: 'ill_solve_it', phrases: ["i'll solve it", 'i will solve', 'let me solve', 'i want to solve', 'myself'] },
    { command: 'describe_diagram', phrases: ['describe', 'describe the diagram', 'what do you see', 'describe the graph', 'what is shown'] },
    { command: 'read_again', phrases: ['read again', 'repeat', 'say again', 'read it again'] },
  ],
  solution: [
    { command: 'undo_that', phrases: ['undo', 'undo that', 'delete', 'remove last', 'erase that', 'go back one'] },
    { command: 'read_back', phrases: ['read back', 'read my work', 'what have i done', 'my steps', 'read steps'] },
    { command: 'im_done', phrases: ["i'm done", 'done', 'finished', 'complete', 'submit', 'all done', "i am done"] },
  ],
  review: [
    { command: 'export_pdf', phrases: ['export', 'export pdf', 'save as pdf', 'create pdf', 'make pdf', 'generate pdf'] },
    { command: 'start_over', phrases: ['start over', 'redo', 'new problem'] },
    { command: 'read_again', phrases: ['read again', 'read it back', 'repeat'] },
  ],
  export: [
    { command: 'share', phrases: ['share', 'send', 'email', 'share it', 'send it'] },
    { command: 'save', phrases: ['save', 'keep it', 'save to device', 'keep'] },
  ],
  history: [
    { command: 'go_home', phrases: ['go home', 'home', 'back', 'done', 'close'] },
  ],
  settings: [
    { command: 'go_home', phrases: ['go home', 'home', 'done', 'close', 'finished'] },
    { command: 'go_back', phrases: ['go back', 'back'] },
  ],
};

function normalize(text: string): string {
  return text.toLowerCase().trim().replace(/[.,!?;:]/g, '');
}

function fuzzyMatch(input: string, phrases: string[]): boolean {
  const norm = normalize(input);
  return phrases.some((phrase) => {
    const p = normalize(phrase);
    return norm === p || norm.includes(p) || p.includes(norm);
  });
}

export function parseCommand(transcript: string, screen: string): ParsedCommand {
  const all = [...GLOBAL, ...(SCREEN[screen] ?? [])];
  for (const mapping of all) {
    if (fuzzyMatch(transcript, mapping.phrases)) {
      return { type: 'command', command: mapping.command };
    }
  }
  if (transcript.trim().length > 2) {
    return { type: 'freeform', text: transcript.trim() };
  }
  return { type: 'unknown' };
}

export function getScreenHelp(screen: string): string {
  const cmds = SCREEN[screen] ?? [];
  const all = [...cmds, ...GLOBAL];
  return all.map((m) => m.phrases[0]).join(', ');
}
