export const MIN_NODE_MAJOR: number;
export const VTRACER_VERSION: string;
export const CHROME_CANDIDATES: string[];
export const BLENDER_CANDIDATES: string[];

export interface CheckEntry {
  ok: boolean;
  status: string;
  detail: string;
  path?: string | null;
  command?: string;
  source?: string;
  version?: string;
  required?: string;
  checked?: number;
  executionChecked?: boolean;
  verification?: string;
  optional?: boolean;
  purpose?: string;
  model?: string;
  voices?: string;
  fix?: string;
}

export interface DoctorProjectInfo {
  root: string;
  films: string;
  kind: 'user_project' | 'engine_samples' | 'invalid_project';
  isUserProject: boolean;
  usesEngineSamples: boolean;
  hint?: string;
  detail?: string;
  fix?: string;
}

export interface DoctorReport {
  ready: boolean;
  engine: string;
  project: DoctorProjectInfo;
  required: {
    node_modules: CheckEntry;
    node: CheckEntry;
    chrome: CheckEntry;
    ffmpeg: CheckEntry;
    ffprobe: CheckEntry;
    python3: CheckEntry;
    numpy: CheckEntry;
  };
  optional: {
    blender: CheckEntry;
    vtracer: CheckEntry;
    kokoro: CheckEntry;
  };
  next: string[];
}

export function checkNodeModules(engine: string): CheckEntry;
export function runDoctor(options: {
  engine: string;
  project: {root: string; films: string};
  env?: NodeJS.ProcessEnv;
  nodeVersion?: string;
  chromeCandidates?: string[];
  blenderCandidates?: string[];
}): DoctorReport;
