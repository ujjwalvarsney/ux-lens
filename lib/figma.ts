const FIGMA_API_BASE = 'https://api.figma.com/v1';
const MAX_STYLES = 50;

export interface FigmaConfig {
  token: string;
  fileUrl: string;
}

export interface FigmaFrame {
  name: string;
  type: string;
  width?: number;
  height?: number;
}

export interface FigmaPage {
  name: string;
  frames: FigmaFrame[];
}

export interface FigmaStyle {
  name: string;
  styleType: string;
}

export interface FigmaVariableCollection {
  name: string;
  modes: string[];
  variableCount: number;
}

export type FigmaVariablesResult =
  | { status: 'ok'; collections: FigmaVariableCollection[] }
  | { status: 'unavailable'; reason: string };

export interface FigmaFileSummary {
  name: string;
  lastModified: string;
  pages: FigmaPage[];
  styles: FigmaStyle[];
  styleCount: number;
  variables: FigmaVariablesResult;
}

interface FigmaNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaNode[];
  absoluteBoundingBox?: { width: number; height: number };
}

export interface FigmaFileResponse {
  name: string;
  lastModified: string;
  document: FigmaNode;
  styles?: Record<string, { name: string; styleType: string }>;
}

interface FigmaVariablesResponse {
  meta?: {
    variableCollections?: Record<string, {
      name: string;
      modes?: { modeId: string; name: string }[];
      variableIds?: string[];
    }>;
  };
}

export class FigmaApiError extends Error {
  constructor(public status: number) {
    super(`Figma responded with HTTP ${status}`);
  }
}

export function parseFigmaFileKey(input: string): string | null {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/figma\.com\/(?:file|design|proto|board)\/([A-Za-z0-9]+)/);
  if (fromUrl) return fromUrl[1];
  return /^[A-Za-z0-9]{10,}$/.test(trimmed) ? trimmed : null;
}

export async function figmaGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${FIGMA_API_BASE}${path}`, {
    headers: { 'X-Figma-Token': token },
    cache: 'no-store',
  });
  if (!res.ok) throw new FigmaApiError(res.status);
  return (await res.json()) as T;
}

export function summarizeFigmaFile(file: FigmaFileResponse, variables: FigmaVariablesResult): FigmaFileSummary {
  const pages: FigmaPage[] = (file.document.children ?? []).map((page) => ({
    name: page.name,
    frames: (page.children ?? []).map((node) => ({
      name: node.name,
      type: node.type,
      width: node.absoluteBoundingBox?.width,
      height: node.absoluteBoundingBox?.height,
    })),
  }));

  const allStyles = Object.values(file.styles ?? {}).map((s) => ({ name: s.name, styleType: s.styleType }));

  return {
    name: file.name,
    lastModified: file.lastModified,
    pages,
    styles: allStyles.slice(0, MAX_STYLES),
    styleCount: allStyles.length,
    variables,
  };
}

export function summarizeFigmaVariables(response: FigmaVariablesResponse): FigmaVariablesResult {
  const collections = Object.values(response.meta?.variableCollections ?? {}).map((c) => ({
    name: c.name,
    modes: (c.modes ?? []).map((m) => m.name),
    variableCount: c.variableIds?.length ?? 0,
  }));
  return { status: 'ok', collections };
}
