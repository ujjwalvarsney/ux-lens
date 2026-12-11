'use client';

import { useState } from 'react';
import { Loader2, Zap, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFigmaConfig } from '@/hooks/useFigmaConfig';
import type { FigmaFileSummary } from '@/lib/figma';

const inputClass = 'w-full text-sm bg-muted px-3 py-1.5 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring';

export function FigmaSettings() {
  const { value, setValue } = useFigmaConfig();
  const [busy, setBusy] = useState<'test' | 'read' | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [summary, setSummary] = useState<FigmaFileSummary | null>(null);

  const call = async (action: 'test' | 'read') => {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch('/api/figma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, token: value.token, fileUrl: value.fileUrl }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) {
        setMessage({ kind: 'error', text: body.error || 'Figma could not be reached. Try again.' });
        return;
      }
      if (action === 'test') {
        setMessage({ kind: 'ok', text: `Connected as ${body.handle}.` });
      } else {
        setSummary(body.summary);
        setMessage({ kind: 'ok', text: `Loaded "${body.summary.name}".` });
      }
    } catch {
      setMessage({ kind: 'error', text: 'Network error. Check your connection and try again.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-medium text-sm mb-1">Figma</h2>
        <p className="text-sm text-muted-foreground mb-3">
          Connect your Figma account so UX Lens can read files, screens, styles, and design tokens (variables).
          Create a personal access token in Figma under Settings, then Security. The token is stored in your browser only.
        </p>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium">Personal access token</label>
            <input
              type="password"
              value={value.token}
              onChange={(e) => setValue({ ...value, token: e.target.value })}
              placeholder="figd_..."
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Figma file link</label>
            <input
              type="text"
              value={value.fileUrl}
              onChange={(e) => setValue({ ...value, fileUrl: e.target.value })}
              placeholder="https://www.figma.com/design/..."
              className={inputClass}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => call('test')} disabled={!value.token.trim() || busy !== null}>
              {busy === 'test' ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} /> : <Zap className="h-3.5 w-3.5" strokeWidth={1.5} />}
              Test connection
            </Button>
            <Button size="sm" onClick={() => call('read')} disabled={!value.token.trim() || !value.fileUrl.trim() || busy !== null}>
              {busy === 'read' ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} /> : <Download className="h-3.5 w-3.5" strokeWidth={1.5} />}
              Read file
            </Button>
          </div>

          {message && (
            <p className={message.kind === 'ok' ? 'text-xs text-green-600 dark:text-green-400' : 'text-xs text-destructive'}>
              {message.text}
            </p>
          )}
        </div>
      </div>

      {summary && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-card text-sm">
            <div className="font-medium">{summary.name}</div>
            <div className="text-xs text-muted-foreground">Last modified {new Date(summary.lastModified).toLocaleString()}</div>
          </div>

          <div>
            <h3 className="font-medium text-sm mb-2">Pages and top-level screens</h3>
            <div className="space-y-2">
              {summary.pages.map((page) => (
                <div key={page.name} className="p-3 rounded-lg border border-border">
                  <div className="text-sm font-medium">{page.name}</div>
                  {page.frames.length > 0 ? (
                    <ul className="mt-1 text-xs text-muted-foreground space-y-0.5">
                      {page.frames.map((frame, i) => (
                        <li key={`${frame.name}-${i}`}>
                          {frame.name}
                          {frame.width && frame.height ? ` (${Math.round(frame.width)} x ${Math.round(frame.height)})` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">No top-level frames on this page.</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-medium text-sm mb-2">Design tokens</h3>
            {summary.variables.status === 'ok' ? (
              summary.variables.collections.length > 0 ? (
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {summary.variables.collections.map((c) => (
                    <li key={c.name}>
                      {c.name}: {c.variableCount} variables, modes {c.modes.join(', ') || 'none'}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">This file has no variables.</p>
              )
            ) : (
              <p className="text-xs text-muted-foreground">{summary.variables.reason}</p>
            )}
          </div>

          <div>
            <h3 className="font-medium text-sm mb-2">Styles ({summary.styleCount})</h3>
            {summary.styles.length > 0 ? (
              <ul className="text-xs text-muted-foreground space-y-0.5">
                {summary.styles.map((style, i) => (
                  <li key={`${style.name}-${i}`}>
                    {style.name} <span className="opacity-60">({style.styleType.toLowerCase()})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No published styles in this file.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
