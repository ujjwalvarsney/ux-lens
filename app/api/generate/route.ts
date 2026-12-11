import { streamObject } from 'ai';
import { createModel, hasUsableCredentials, getProviderOptions, type ProviderConfig } from '@/lib/model-factory';
import { resolveGenerationSchema } from '@/lib/schemas';
import { SectionType } from '@/lib/types';

export async function POST(req: Request) {
  const { provider, system, sectionType, instruction, schemaKey, groundedFindings } = await req.json();

  if (!hasUsableCredentials(provider as ProviderConfig)) {
    return new Response(JSON.stringify({ error: 'No AI provider configured' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const schema = resolveGenerationSchema(sectionType as SectionType, schemaKey);
  if (!schema) {
    return new Response(JSON.stringify({ error: `Unknown section type: ${sectionType}` }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const model = await createModel(provider);

    const effectiveSystem = groundedFindings
      ? `${system}\n\nGrounded research (from live web search):\n${groundedFindings}\n\nWhen a specific claim (e.g. a real product reference like "precedent" or "usedBy") is directly backed by one of these findings, attach that exact title/URL as its own inline "source" field on that specific claim - do not attach it elsewhere. Also list every source used in the top-level "sources" field. Leave "source"/"sources" empty for anything not actually grounded in the findings above.`
      : system;

    const result = streamObject({
      model,
      schema,
      system: effectiveSystem,
      prompt: instruction || 'Generate a comprehensive analysis for this BRD.',
      providerOptions: getProviderOptions(provider),
      onError: ({ error }) => {
        console.error(`[generate] ${provider?.type} ${sectionType} failed:`, error);
      },
    });

    return result.toTextStreamResponse();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
