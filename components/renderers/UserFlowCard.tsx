'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { UserFlowsData } from '@/lib/schemas';

interface UserFlowCardProps {
  data: unknown;
}

export function UserFlowCard({ data }: UserFlowCardProps) {
  const flows = data as UserFlowsData;
  if (!flows?.flows) return null;

  const fullText = flows.flows
    .map((f) => `${f.name}\n${f.description}\n\nNotes:\n${f.notes.join('\n')}`)
    .join('\n\n---\n\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">User flows</h3>
        <CopyButton text={fullText} />
      </div>

      {flows.flows.map((flow, i) => (
        <Card key={i}>
          <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="text-sm">{flow.name}</CardTitle>
              <p className="text-xs text-muted-foreground">{flow.description}</p>
            </div>
          </CardHeader>
          <CardContent>
            <MermaidDiagram code={flow.mermaidCode} id={`flow-${i}`} flowName={flow.name} />
            {flow.notes?.length > 0 && (
              <div className="mt-3 space-y-1">
                <h5 className="text-xs font-medium">Notes</h5>
                <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                  {flow.notes.map((note, j) => (
                    <li key={j}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <SourcesRow sources={flows.sources} />
    </div>
  );
}

function MermaidDiagram({ code, id, flowName }: { code: string; id: string; flowName: string }) {
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function render() {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default',
          securityLevel: 'loose',
        });
        const { svg: rendered } = await mermaid.render(`mermaid-${id}`, code);
        if (!cancelled) setSvg(rendered);
      } catch (err) {
        if (!cancelled) {
          setError('Could not render diagram');
          console.warn('Mermaid render error:', err);
        }
      }
    }
    render();
    return () => { cancelled = true; };
  }, [code, id]);

  if (error) {
    return (
      <div className="bg-muted rounded-md p-3">
        <p className="text-xs text-muted-foreground mb-2">{error}</p>
        <pre className="text-xs font-mono overflow-x-auto">{code}</pre>
      </div>
    );
  }

  if (!svg) {
    return <div className="h-32 bg-muted/60 rounded-md flex items-center justify-center text-xs text-muted-foreground">Rendering diagram</div>;
  }

  return (
    <div className="space-y-1.5">
      <div
        ref={containerRef}
        className="overflow-x-auto bg-muted/30 rounded-md p-2"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <div className="flex justify-end">
        <ExportMenu figmaSvg={svg} figJamItems={[`${flowName}\n(see diagram - paste into Figma for the vector version)`]} />
      </div>
    </div>
  );
}
