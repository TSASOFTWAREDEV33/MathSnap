export interface ProblemAnalysis {
  problemText: string;
  latexForm: string;
  problemType: string;
  diagramDescription?: string | null;
  gradeLevel?: string;
}

export interface SolutionStep {
  spoken: string;
  latex: string;
  readable: string;
}

export interface SavedSolution {
  id: string;
  title: string;
  savedAt: string;
  problem: ProblemAnalysis;
  steps: SolutionStep[];
}

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

export type KnownCommand =
  | 'help'
  | 'go_home'
  | 'go_back'
  | 'read_again'
  | 'new_problem'
  | 'open_camera'
  | 'upload_file'
  | 'my_solutions'
  | 'settings'
  | 'solve_for_me'
  | 'ill_solve_it'
  | 'describe_diagram'
  | 'next_step'
  | 'undo_that'
  | 'read_back'
  | 'im_done'
  | 'start_over'
  | 'export_pdf'
  | 'share'
  | 'save'
  | 'retry'
  | 'upload';

export type ParsedCommand =
  | { type: 'command'; command: KnownCommand }
  | { type: 'freeform'; text: string }
  | { type: 'unknown' };
