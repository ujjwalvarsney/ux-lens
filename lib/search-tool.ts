import { tool } from 'ai';
import { z } from 'zod';

export type SearchProviderType = 'none' | 'tavily' | 'brave';

export interface SearchProviderConfig {
  type: SearchProviderType;
  apiKey: string;
}

export const DEFAULT_SEARCH_PROVIDER: SearchProviderConfig = { type: 'none', apiKey: '' };

export function hasSearchProvider(config?: SearchProviderConfig | null): boolean {
  return Boolean(config && config.type !== 'none' && config.apiKey?.trim());
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

async function searchTavily(apiKey: string, query: string): Promise<SearchResult[]> {
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey, query, max_results: 5 }),
  });
  if (!res.ok) throw new Error(`Tavily search failed: ${res.status}`);
  const data = await res.json();
  return (data.results ?? []).map((r: { title: string; url: string; content: string }) => ({
    title: r.title,
    url: r.url,
    snippet: r.content,
  }));
}

async function searchBrave(apiKey: string, query: string): Promise<SearchResult[]> {
  const res = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=5`, {
    headers: { Accept: 'application/json', 'X-Subscription-Token': apiKey },
  });
  if (!res.ok) throw new Error(`Brave search failed: ${res.status}`);
  const data = await res.json();
  return (data.web?.results ?? []).map((r: { title: string; url: string; description: string }) => ({
    title: r.title,
    url: r.url,
    snippet: r.description,
  }));
}

export function createWebSearchTool(config: SearchProviderConfig) {
  return tool({
    description: 'Search the web for real, current, verifiable information (e.g. real products, current tools, up-to-date facts).',
    inputSchema: z.object({
      query: z.string().describe('The search query'),
    }),
    execute: async ({ query }) => {
      return config.type === 'tavily'
        ? searchTavily(config.apiKey, query)
        : searchBrave(config.apiKey, query);
    },
  });
}
