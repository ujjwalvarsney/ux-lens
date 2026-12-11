import { createModel, hasUsableCredentials, type ProviderConfig } from '@/lib/model-factory';
import { hasSearchProvider, type SearchProviderConfig } from '@/lib/search-tool';
import { runGroundedResearch } from '@/lib/grounded-research';

export async function POST(req: Request) {
  const { provider, searchProvider, topic } = await req.json();

  if (!hasUsableCredentials(provider as ProviderConfig)) {
    return new Response(JSON.stringify({ error: 'No AI provider configured' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const searchConfig = searchProvider as SearchProviderConfig | undefined;
  if (!hasSearchProvider(searchConfig)) {
    return new Response(JSON.stringify({ findings: null }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const model = await createModel(provider);
    const findings = await runGroundedResearch(model, searchConfig!, topic || '');
    return new Response(JSON.stringify({ findings }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    // Research is best-effort - never block the main generation on a failure here.
    return new Response(JSON.stringify({ findings: null }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
