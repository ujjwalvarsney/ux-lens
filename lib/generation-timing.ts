const PREFIX = 'brd-lens-timing-';
const MAX_SAMPLES = 5;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function getDurations(key: string): number[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function recordDuration(key: string, seconds: number): void {
  if (!isBrowser()) return;
  try {
    const updated = [...getDurations(key), seconds].slice(-MAX_SAMPLES);
    localStorage.setItem(PREFIX + key, JSON.stringify(updated));
  } catch {}
}

export function getEstimate(key: string, fallbackSeconds: number): number {
  const durations = getDurations(key);
  if (!durations.length) return fallbackSeconds;
  return Math.max(1, Math.round(durations.reduce((a, b) => a + b, 0) / durations.length));
}
