import { generateText, stepCountIs, type LanguageModel } from 'ai';
import { createWebSearchTool, type SearchProviderConfig } from './search-tool';

const NO_RESEARCH_MARKER = 'NO_RESEARCH_NEEDED';

/**
 * Best-effort pre-flight research step. The model itself decides whether the
 * task actually needs real, current, verifiable facts - if not, this is a
 * single cheap call and no web search happens. Never throws: research is a
 * nice-to-have and must not block the main generation if it fails.
 */
export async function runGroundedResearch(
  model: LanguageModel,
  config: SearchProviderConfig,
  topic: string
): Promise<string | null> {
  try {
    const { text } = await generateText({
      model,
      tools: { web_search: createWebSearchTool(config) },
      stopWhen: stepCountIs(4),
      system: `Decide if the following task needs real, current, verifiable research (e.g. specific real products, current tools, up-to-date facts) to answer well.
If not, reply with exactly "${NO_RESEARCH_MARKER}" and nothing else.
If yes, use the web_search tool to find real information, then summarize your findings as a list of entries in the form "[Title](url): note", nothing else.`,
      prompt: topic,
    });

    return text.includes(NO_RESEARCH_MARKER) ? null : text;
  } catch {
    return null;
  }
}
