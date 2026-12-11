import { createOpenAI } from '@ai-sdk/openai';
import { createGroq } from '@ai-sdk/groq';
import type { LanguageModel } from 'ai';
import { STALE_OPENROUTER_FREE_MODELS } from './constants';

export interface ProviderConfig {
  type: string;
  keys: string[];
  model?: string;
  baseUrl?: string;
}

export function hasUsableCredentials(provider: ProviderConfig | undefined): boolean {
  return Boolean(provider?.keys?.length) || provider?.type === 'ollama';
}

/**
 * Per-provider tuning for structured-output (schema-constrained JSON) calls.
 * `@ai-sdk/openai`'s `strictJsonSchema` defaults to `true`, which asks the model's API to
 * enforce the JSON schema exactly. Real OpenAI reliably supports this, but every other
 * provider here rides the OpenAI-compatible `.chat()` wrapper (Groq, OpenRouter, Ollama,
 * Gemini) without OpenAI's actual strict-mode guarantees - when a model can't satisfy it,
 * it can return no parseable JSON at all, which surfaces as a confusing
 * "Type validation failed: Value: undefined" error further downstream. Relax it for all
 * of them; only real OpenAI keeps the stricter default.
 */
export function getProviderOptions(provider: ProviderConfig): Record<string, Record<string, boolean>> | undefined {
  if (provider.type === 'groq') {
    return { groq: { structuredOutputs: true, strictJsonSchema: false } };
  }
  if (provider.type === 'openrouter' || provider.type === 'ollama' || provider.type === 'gemini') {
    return { openai: { strictJsonSchema: false } };
  }
  return undefined;
}

export async function createModel(provider: ProviderConfig): Promise<LanguageModel> {
  switch (provider.type) {
    case 'groq':
      // Groq's structured-output support doesn't fully match OpenAI's strict json_schema
      // mode - the generic OpenAI-compatible wrapper sent `strict: true` unconditionally,
      // which Groq doesn't reliably honor and could return no parseable JSON at all. The
      // dedicated Groq provider knows how to talk to Groq's actual API; the `strictJsonSchema`
      // relaxation is passed per-call via `getProviderOptions()` below.
      return createGroq({
        apiKey: provider.keys[0],
      })(provider.model || 'openai/gpt-oss-20b');

    case 'openai':
      return createOpenAI({
        apiKey: provider.keys[0],
      }).chat(provider.model || 'gpt-4o');

    case 'openrouter': {
      // OpenRouter's free-tier catalog rotates and retires specific models often (a
      // previously-selected free slug can start erroring with "unavailable for free, use
      // this slug instead"), so fall back to the always-current auto-router if a saved
      // selection is one we know has gone stale, rather than repeatedly failing silently.
      const model = provider.model && !STALE_OPENROUTER_FREE_MODELS.includes(provider.model)
        ? provider.model
        : 'openrouter/free';
      return createOpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: provider.keys[0],
        name: 'openrouter',
      }).chat(model);
    }

    case 'ollama':
      return createOpenAI({
        baseURL: provider.baseUrl || 'http://localhost:11434/v1',
        apiKey: 'ollama',
        name: 'ollama',
      }).chat(provider.model || 'llama3.1');

    case 'gemini': {
      // Gemini supports an OpenAI-compatible endpoint
      return createOpenAI({
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        apiKey: provider.keys[0],
        name: 'gemini',
      }).chat(provider.model || 'gemini-3.6-flash');
    }

    case 'anthropic': {
      // Anthropic needs its own SDK - dynamic import to handle version issues
      try {
        const { createAnthropic } = await import('@ai-sdk/anthropic');
        return createAnthropic({
          apiKey: provider.keys[0],
        })(provider.model || 'claude-sonnet-4-20250514') as unknown as LanguageModel;
      } catch {
        throw new Error(
          'Anthropic provider failed to initialize. Try a different provider.'
        );
      }
    }

    default:
      throw new Error(`Unknown provider: ${provider.type}`);
  }
}
