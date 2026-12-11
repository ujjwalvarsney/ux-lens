import { summarizeSectionData } from './schemas';
import { SectionType } from './types';

/**
 * Builds the shared document context block used by every chat surface
 * (General Chat + all 8 section chats) for a given project.
 *
 * This block is placed at the very start of every system prompt and stays
 * byte-identical across all chat surfaces and across turns within a thread,
 * as long as the BRD text and completed-section data haven't changed. That
 * stable, repeated prefix is what lets providers with prompt/context caching
 * (Gemini, Groq, OpenAI-compatible APIs) serve it at a steep discount - or
 * for free - instead of reprocessing the full document on every message.
 *
 * Completed sections are embedded as compact one-line summaries rather than
 * their full structured data - full data would grow unbounded as more
 * sections complete, since it gets re-embedded in every remaining prompt.
 */
export function buildDocumentContext(
  brdText: string,
  completedSections: Record<string, unknown>
): string {
  const entries = Object.entries(completedSections)
    .map(([key, data]) => {
      const summary = summarizeSectionData(key as SectionType, data);
      return summary ? `- ${key}: ${summary}` : null;
    })
    .filter(Boolean);

  const sectionsBlock =
    entries.length > 0
      ? `\n\nCompleted analysis sections so far:\n${entries.join('\n')}`
      : '';

  return `BUSINESS REQUIREMENTS DOCUMENT (BRD):
---
${brdText}
---${sectionsBlock}`;
}
