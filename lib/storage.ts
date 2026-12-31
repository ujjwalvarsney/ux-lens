import { Project, ProviderConfig, Section, SectionType, SECTION_TYPES } from './types';
import { DEFAULT_PROVIDERS, STALE_OPENROUTER_FREE_MODELS } from './constants';
import { DEFAULT_SEARCH_PROVIDER, type SearchProviderConfig } from './search-tool';
import type { FigmaConfig } from './figma';

const PROJECTS_KEY = 'brd-lens-projects';
const PROVIDERS_KEY = 'brd-lens-providers';
const SIDEBAR_COLLAPSED_KEY = 'brd-lens-sidebar-collapsed';
const CUSTOM_INSTRUCTIONS_KEY = 'brd-lens-custom-instructions';
const SEARCH_PROVIDER_KEY = 'brd-lens-search-provider';
const FIGMA_KEY = 'brd-lens-figma';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function safeGetItem(key: string): string | null {
  if (!isBrowser()) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  if (!isBrowser()) return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function createEmptySections(): Record<SectionType, Section> {
  const sections = {} as Record<SectionType, Section>;
  for (const type of SECTION_TYPES) {
    sections[type] = { status: 'not_started', data: null };
  }
  return sections;
}

// --- Projects ---

export function getProjects(): Project[] {
  const raw = safeGetItem(PROJECTS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Project[];
  } catch {
    return [];
  }
}

export function getProject(id: string): Project | null {
  const projects = getProjects();
  return projects.find((p) => p.id === id) ?? null;
}

export const PROJECTS_UPDATED_EVENT = 'ux-lens:projects-updated';

function notifyProjectsUpdated(): void {
  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent(PROJECTS_UPDATED_EVENT));
  }
}

export function saveProject(project: Project): boolean {
  const projects = getProjects();
  const index = projects.findIndex((p) => p.id === project.id);
  if (index >= 0) {
    projects[index] = project;
  } else {
    projects.unshift(project);
  }
  const ok = safeSetItem(PROJECTS_KEY, JSON.stringify(projects));
  if (ok) notifyProjectsUpdated();
  return ok;
}

export function createProject(
  name: string,
  brdText: string,
  brdFileName?: string,
  options?: { maskedBrdText?: string; privacyMap?: Record<string, string> }
): Project {
  const project: Project = {
    id: crypto.randomUUID(),
    name,
    brdText,
    maskedBrdText: options?.maskedBrdText,
    privacyMap: options?.privacyMap,
    brdFileName,
    createdAt: new Date().toISOString(),
    lastOpenedAt: new Date().toISOString(),
    sections: createEmptySections(),
  };
  saveProject(project);
  return project;
}

export function deleteProject(id: string): boolean {
  const projects = getProjects().filter((p) => p.id !== id);
  const ok = safeSetItem(PROJECTS_KEY, JSON.stringify(projects));
  if (ok) notifyProjectsUpdated();
  return ok;
}

export function updateProjectSection(
  projectId: string,
  sectionType: SectionType,
  updates: Partial<Section>
): Project | null {
  const project = getProject(projectId);
  if (!project) return null;
  project.sections[sectionType] = {
    ...project.sections[sectionType],
    ...updates,
  };
  project.lastOpenedAt = new Date().toISOString();
  saveProject(project);
  return project;
}

export function updateProjectLastOpened(projectId: string): void {
  const project = getProject(projectId);
  if (!project) return;
  project.lastOpenedAt = new Date().toISOString();
  saveProject(project);
}

export function renameProject(id: string, name: string): Project | null {
  const project = getProject(id);
  if (!project) return null;
  project.name = name;
  saveProject(project);
  return project;
}

export function updateProjectBrd(id: string, newText: string): Project | null {
  const project = getProject(id);
  if (!project) return null;

  const history = project.brdHistory ?? [];
  history.push({ text: project.brdText, savedAt: new Date().toISOString() });

  project.brdHistory = history;
  project.brdText = newText;
  project.lastOpenedAt = new Date().toISOString();

  for (const type of SECTION_TYPES) {
    if (project.sections[type].status === 'done') {
      project.sections[type].outdated = true;
    }
  }

  saveProject(project);
  return project;
}

// --- Sidebar UI state ---

export function getSidebarCollapsed(): boolean {
  const raw = safeGetItem(SIDEBAR_COLLAPSED_KEY);
  if (raw === null) return true;
  return raw === 'true';
}

export function setSidebarCollapsed(collapsed: boolean): void {
  safeSetItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
}

// --- Output customization ---

export function getCustomInstructions(): string {
  return safeGetItem(CUSTOM_INSTRUCTIONS_KEY) ?? '';
}

export function setCustomInstructions(value: string): void {
  safeSetItem(CUSTOM_INSTRUCTIONS_KEY, value);
}

// --- Providers ---

export function getProviderConfig(): ProviderConfig {
  const raw = safeGetItem(PROVIDERS_KEY);
  if (!raw) return { providers: DEFAULT_PROVIDERS };
  try {
    const parsed = JSON.parse(raw) as ProviderConfig;
    const knownIds = new Set(parsed.providers.map((p) => p.id));
    const missing = DEFAULT_PROVIDERS.filter((p) => !knownIds.has(p.id));
    const providers = (missing.length === 0 ? parsed.providers : [...parsed.providers, ...missing]).map((p) =>
      p.type === 'openrouter' && p.model && STALE_OPENROUTER_FREE_MODELS.includes(p.model)
        ? { ...p, model: undefined }
        : p
    );
    return { providers };
  } catch {
    return { providers: DEFAULT_PROVIDERS };
  }
}

export function saveProviderConfig(config: ProviderConfig): boolean {
  return safeSetItem(PROVIDERS_KEY, JSON.stringify(config));
}

export function getActiveProviders(): ProviderConfig['providers'] {
  const config = getProviderConfig();
  return config.providers
    .filter((p) => p.enabled && p.keys.length > 0)
    .sort((a, b) => a.priority - b.priority);
}

// --- Grounded web research ---

export function getSearchProvider(): SearchProviderConfig {
  const raw = safeGetItem(SEARCH_PROVIDER_KEY);
  if (!raw) return DEFAULT_SEARCH_PROVIDER;
  try {
    return JSON.parse(raw) as SearchProviderConfig;
  } catch {
    return DEFAULT_SEARCH_PROVIDER;
  }
}

export function setSearchProvider(config: SearchProviderConfig): void {
  safeSetItem(SEARCH_PROVIDER_KEY, JSON.stringify(config));
}

// --- Figma ---

export function getFigmaConfig(): FigmaConfig {
  const raw = safeGetItem(FIGMA_KEY);
  if (!raw) return { token: '', fileUrl: '' };
  try {
    return JSON.parse(raw) as FigmaConfig;
  } catch {
    return { token: '', fileUrl: '' };
  }
}

export function setFigmaConfig(config: FigmaConfig): void {
  safeSetItem(FIGMA_KEY, JSON.stringify(config));
}
