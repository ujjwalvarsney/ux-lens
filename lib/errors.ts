export const GENERATION_FAILED_MESSAGE = 'The AI did not return a usable result. Please try again, or switch provider in Settings.';

export function toReadableErrorMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.error === 'string') return parsed.error;
  } catch {
    // Not JSON - fall through and use the raw text.
  }
  return raw;
}
