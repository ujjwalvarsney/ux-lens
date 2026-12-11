'use client';

import { useState } from 'react';
import { Loader2, Check } from 'lucide-react';
import type { GenerationPhase } from '@/hooks/useGenerationPhase';

interface GenerationChecklistProps {
  phase: GenerationPhase;
  elapsedSeconds: number;
  lastFindings: string | null;
  lastResearchSeconds: number | null;
  generatingLabel: string;
  researchingLabel?: string;
}

export function GenerationChecklist({
  phase,
  elapsedSeconds,
  lastFindings,
  lastResearchSeconds,
  generatingLabel,
  researchingLabel = 'Searching the web for real examples',
}: GenerationChecklistProps) {
  const [showDetails, setShowDetails] = useState(false);

  if (phase === 'idle') return null;

  const researching = phase === 'researching';
  const researchDone = phase === 'generating' && lastResearchSeconds !== null;

  return (
    <div className="space-y-1.5 text-sm">
      {(researching || researchDone) && (
        <div className="rounded-lg bg-muted px-3 py-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            {researching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            ) : (
              <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
            )}
            <span className="flex-1">
              {researching
                ? `${researchingLabel}... ${elapsedSeconds}s elapsed`
                : `Searched the web (${lastResearchSeconds}s)`}
            </span>
            {researchDone && lastFindings && (
              <button
                onClick={() => setShowDetails((v) => !v)}
                className="text-xs underline text-muted-foreground shrink-0"
              >
                {showDetails ? 'Hide details' : 'Show details'}
              </button>
            )}
          </div>
          {researchDone && showDetails && lastFindings && (
            <pre className="mt-2 text-xs whitespace-pre-wrap text-muted-foreground border-t border-border pt-2 font-sans">
              {lastFindings}
            </pre>
          )}
        </div>
      )}

      {phase === 'generating' && (
        <div className="flex items-center gap-2 text-muted-foreground bg-muted rounded-lg px-3 py-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
          <span>{generatingLabel}... {elapsedSeconds}s elapsed</span>
        </div>
      )}
    </div>
  );
}
