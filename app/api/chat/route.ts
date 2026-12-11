import { streamText, convertToModelMessages } from 'ai';
import { createModel, hasUsableCredentials, type ProviderConfig } from '@/lib/model-factory';

export async function POST(req: Request) {
  const { messages: rawMessages, provider, system } = await req.json();

  if (!hasUsableCredentials(provider as ProviderConfig)) {
    return new Response(JSON.stringify({ error: 'No AI provider configured' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const model = await createModel(provider);

    const uiMessages = rawMessages.map((m: Record<string, unknown>) => {
      if (m.parts) return m;
      return {
        ...m,
        parts: [{ type: 'text', text: m.content ?? '' }],
      };
    });
    const messages = await convertToModelMessages(uiMessages);

    const result = streamText({
      model,
      system,
      messages,
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        const msg = error instanceof Error ? error.message : String(error);
        console.error('[chat]', msg);
        return msg;
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
