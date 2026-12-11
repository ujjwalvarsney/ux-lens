import { createWebSearchTool, type SearchProviderConfig } from '@/lib/search-tool';

export async function POST(req: Request) {
  const { type, apiKey } = (await req.json()) as SearchProviderConfig;

  if (!apiKey?.trim()) {
    return new Response(JSON.stringify({ error: 'No API key provided' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const tool = createWebSearchTool({ type, apiKey });
    // @ts-expect-error - execute() doesn't need real tool-execution options for a direct test call
    await tool.execute({ query: 'UX design' }, {});
    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
