export type ProviderType = 'gemini' | 'groq' | 'openai' | 'anthropic' | 'ollama' | 'openrouter';

export type ProviderHealth = 'green' | 'yellow' | 'red' | 'unknown';

export interface Provider {
  id: string;
  name: string;
  type: ProviderType;
  keys: string[];
  priority: number;
  health: ProviderHealth;
  healthError?: string;
  enabled: boolean;
  baseUrl?: string;
  model?: string;
}

export interface ProviderConfig {
  providers: Provider[];
}

export type SectionType =
  | 'summary'
  | 'grey_areas'
  | 'brainstorm'
  | 'research'
  | 'layouts'
  | 'design'
  | 'personas'
  | 'user_flows'
  | 'edge_cases';

export type SectionStatus = 'not_started' | 'generating' | 'done';

export interface Section {
  status: SectionStatus;
  data: unknown;
  outdated?: boolean;
}

export interface BrdRevision {
  text: string;
  savedAt: string;
}

export interface Project {
  id: string;
  name: string;
  brdText: string;
  maskedBrdText?: string;
  privacyMap?: Record<string, string>;
  brdFileName?: string;
  createdAt: string;
  lastOpenedAt: string;
  sections: Record<SectionType, Section>;
  brdHistory?: BrdRevision[];
}

export interface BrdStats {
  wordCount: number;
  estimatedPages: number;
  requirementsCount: number;
  rolesDetected: string[];
}

export type ExportMode = 'stakeholder' | 'design' | 'full';
export type ExportFormat = 'pdf' | 'markdown';

export const SECTION_TYPES: SectionType[] = [
  'summary',
  'grey_areas',
  'brainstorm',
  'research',
  'layouts',
  'design',
  'personas',
  'user_flows',
  'edge_cases',
];
