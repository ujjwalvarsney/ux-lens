interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { output_modalities?: string[] };
}

const EXCLUDE_KEYWORDS = ['guard', 'moderat', 'content-safety', 'content safety', 'safety classifier', 'embedding', 'rerank'];

/**
 * Curated quality tiers for structured-output reliability - the exact capability that
 * caused the Groq bug when a model doesn't properly honor JSON-schema generation.
 * Based on research: only these 5 free models declare OpenRouter's own `structured_outputs`
 * capability flag at all, and are further ranked by real-world fit for this app's use case
 * (see conversation - Nemotron 3 Super is externally benchmarked specifically on
 * instruction-following/structured-output tasks; the Nex-N2.5 pair is the next-best
 * verified alternative; the rest support the flag but come with caveats - "Preview"
 * stability or very small parameter count).
 */
const STRUCTURED_OUTPUT_TIERS: Record<string, string> = {
  'nvidia/nemotron-3-super-120b-a12b:free': 'Best',
  'nex-agi/nex-n2.5-pro:free': 'Better',
  'nex-agi/nex-n2.5-mini:free': 'Good',
  'dots-studio/dots-3-note-preview:free': 'Good',
  'liquid/lfm-2.5-2.6b:free': 'Good',
};

function isSuitableChatModel(m: OpenRouterModel): boolean {
  // Exclude anything that isn't a plain text-out model (e.g. Lyria outputs audio).
  const outputModalities = m.architecture?.output_modalities ?? ['text'];
  if (outputModalities.length !== 1 || outputModalities[0] !== 'text') return false;

  // OpenRouter has no structured "category" field - guardrail/classifier models
  // (e.g. "Nemotron Content Safety") look like normal text models by modality alone,
  // so fall back to a keyword check against the id/name/description.
  const haystack = `${m.id} ${m.name} ${m.description ?? ''}`.toLowerCase();
  if (EXCLUDE_KEYWORDS.some((kw) => haystack.includes(kw))) return false;

  return true;
}

export async function GET() {
  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return Response.json({ models: [] });
    }

    const data = (await res.json()) as { data: OpenRouterModel[] };

    const models = (data.data ?? [])
      .filter((m) => m.pricing?.prompt === '0' && m.pricing?.completion === '0' && m.id !== 'openrouter/free')
      .filter(isSuitableChatModel)
      .map((m) => {
        const tier = STRUCTURED_OUTPUT_TIERS[m.id];
        return { id: m.id, label: m.name, tags: [...(tier ? [tier] : []), 'Free', 'Cacheable'] };
      })
      .sort((a, b) => a.label.localeCompare(b.label));

    return Response.json({ models });
  } catch {
    return Response.json({ models: [] });
  }
}
