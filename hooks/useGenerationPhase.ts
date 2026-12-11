'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { hasSearchProvider, type SearchProviderConfig } from '@/lib/search-tool';
import { recordDuration, getEstimate } from '@/lib/generation-timing';

export type GenerationPhase = 'idle' | 'researching' | 'generating';

interface ProviderForChat {
  type: string;
  keys: string[];
  model?: string;
  baseUrl?: string;
}

const DEFAULT_RESEARCH_ESTIMATE_SECONDS = 20;

export function useGenerationPhase() {
  const [phase, setPhase] = useState<GenerationPhase>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastFindings, setLastFindings] = useState<string | null>(null);
  const [lastResearchSeconds, setLastResearchSeconds] = useState<number | null>(null);
  const phaseStartRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    phaseStartRef.current = Date.now();
    setElapsedSeconds(0);
    stopTimer();
    intervalRef.current = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - phaseStartRef.current) / 1000));
    }, 1000);
  }, [stopTimer]);

  useEffect(() => () => stopTimer(), [stopTimer]);

  const runResearchIfNeeded = useCallback(async (
    provider: ProviderForChat | null,
    searchProvider: SearchProviderConfig,
    topic: string
  ): Promise<string | null> => {
    setLastFindings(null);
    setLastResearchSeconds(null);
    if (!hasSearchProvider(searchProvider)) return null;

    setPhase('researching');
    startTimer();
    const start = Date.now();
    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, searchProvider, topic }),
      });
      const durationSeconds = (Date.now() - start) / 1000;
      recordDuration(`research-${searchProvider.type}`, durationSeconds);
      setLastResearchSeconds(Math.round(durationSeconds));
      if (!res.ok) return null;
      const data = await res.json();
      const findings = data.findings ?? null;
      setLastFindings(findings);
      return findings;
    } catch {
      recordDuration(`research-${searchProvider.type}`, (Date.now() - start) / 1000);
      return null;
    }
  }, [startTimer]);

  const startGeneratingPhase = useCallback(() => {
    setPhase('generating');
    startTimer();
  }, [startTimer]);

  const stopPhase = useCallback(() => {
    setPhase('idle');
    stopTimer();
    setLastFindings(null);
    setLastResearchSeconds(null);
  }, [stopTimer]);

  const researchEstimate = useCallback((searchProviderType: string) => {
    return getEstimate(`research-${searchProviderType}`, DEFAULT_RESEARCH_ESTIMATE_SECONDS);
  }, []);

  return {
    phase,
    elapsedSeconds,
    lastFindings,
    lastResearchSeconds,
    runResearchIfNeeded,
    startGeneratingPhase,
    stopPhase,
    researchEstimate,
  };
}
