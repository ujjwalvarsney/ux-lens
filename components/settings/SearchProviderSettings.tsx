'use client';

import { useState } from 'react';
import { Zap, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSearchProvider } from '@/hooks/useSearchProvider';
import type { SearchProviderType } from '@/lib/search-tool';
import { cn } from '@/lib/utils';

const OPTIONS: { type: SearchProviderType; label: string; keyUrl: string }[] = [
  { type: 'none', label: 'Off', keyUrl: '' },
  { type: 'tavily', label: 'Tavily', keyUrl: 'https://app.tavily.com' },
  { type: 'brave', label: 'Brave Search', keyUrl: 'https://brave.com/search/api/' },
];

type Health = 'unknown' | 'green' | 'red';

const HEALTH_COLORS: Record<Health, string> = {
  green: 'bg-green-500',
  red: 'bg-red-500',
  unknown: 'bg-muted-foreground/40',
};

export function SearchProviderSettings() {
  const { value, setValue } = useSearchProvider();
  const [isTesting, setIsTesting] = useState(false);
  const [health, setHealth] = useState<Health>('unknown');
  const [healthError, setHealthError] = useState<string | undefined>(undefined);
  const selected = OPTIONS.find((o) => o.type === value.type) ?? OPTIONS[0];

  const handleSelect = (type: SearchProviderType) => {
    setValue({ type, apiKey: type === value.type ? value.apiKey : '' });
    setHealth('unknown');
    setHealthError(undefined);
  };

  const handleKeyChange = (apiKey: string) => {
    setValue({ type: selected.type, apiKey });
    setHealth('unknown');
    setHealthError(undefined);
  };

  const handleTest = async () => {
    setIsTesting(true);
    try {
      const res = await fetch('/api/search-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: value.type, apiKey: value.apiKey }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setHealth('red');
        setHealthError(body.error || `HTTP ${res.status}`);
        return;
      }
      setHealth('green');
      setHealthError(undefined);
    } catch {
      setHealth('red');
      setHealthError('Network error');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div>
      <h2 className="font-medium text-sm mb-1">Grounded web research</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Lets the AI search the web mid-generation to cite real product references and current facts instead of relying only on training data
      </p>

      <div className="flex items-center gap-1.5 mb-2">
        {OPTIONS.map((opt) => (
          <Button
            key={opt.type}
            type="button"
            variant={value.type === opt.type ? 'default' : 'outline'}
            size="sm"
            className="text-xs h-7"
            onClick={() => handleSelect(opt.type)}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      {selected.type !== 'none' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className={cn('h-2 w-2 rounded-full shrink-0', HEALTH_COLORS[health])} />
            <input
              type="password"
              value={value.apiKey}
              onChange={(e) => handleKeyChange(e.target.value)}
              placeholder={`Paste ${selected.label} API key`}
              className="flex-1 text-sm bg-muted px-3 py-1.5 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Get a free key at{' '}
            <a href={selected.keyUrl} target="_blank" rel="noopener noreferrer" className="underline">
              {selected.keyUrl}
            </a>
          </p>

          {value.apiKey.trim() && (
            <div className="space-y-1">
              <Button variant="outline" size="sm" onClick={handleTest} disabled={isTesting}>
                {isTesting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                    Testing
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Test connection
                  </>
                )}
              </Button>
              {health === 'red' && healthError && (
                <p className="text-xs text-destructive">{healthError}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
