'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { ResearchPlanData } from '@/lib/schemas';

interface ResearchCardProps {
  data: unknown;
}

export function ResearchCard({ data }: ResearchCardProps) {
  const plan = data as ResearchPlanData;
  if (!plan) return null;

  const methodTexts = [
    ...(plan.qualMethods || []).map((m) => `${m.method} (Qualitative)\n${m.description}\nParticipants: ${m.participants} | Duration: ${m.duration}`),
    ...(plan.quantMethods || []).map((m) => `${m.method} (Quantitative)\n${m.description}\nSample size: ${m.sampleSize}`),
  ];
  const fullText = [
    'QUALITATIVE METHODS',
    ...(plan.qualMethods || []).map((m) => `${m.method}: ${m.description} (${m.participants}, ${m.duration})`),
    '',
    'QUANTITATIVE METHODS',
    ...(plan.quantMethods || []).map((m) => `${m.method}: ${m.description} (Sample: ${m.sampleSize})`),
  ].join('\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Research plan</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={methodTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      {plan.qualMethods?.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Qualitative Methods</h4>
          {plan.qualMethods.map((method, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <h5 className="text-sm font-medium">{method.method}</h5>
                <p className="mt-1 text-sm text-muted-foreground">{method.description}</p>
                <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                  <span>Who: <span className="font-medium text-foreground">{method.participants}</span></span>
                  <span>Duration: <span className="font-medium text-foreground">{method.duration}</span></span>
                </div>
                {method.keyQuestions?.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <span className="text-xs font-medium">Sample questions:</span>
                    <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                      {method.keyQuestions.map((q, j) => (
                        <li key={j}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {plan.quantMethods?.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Quantitative Methods</h4>
          {plan.quantMethods.map((method, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <h5 className="text-sm font-medium">{method.method}</h5>
                <p className="mt-1 text-sm text-muted-foreground">{method.description}</p>
                <div className="mt-2 text-xs text-muted-foreground">
                  <span>Sample size: <span className="font-medium text-foreground">{method.sampleSize}</span></span>
                </div>
                {method.metrics?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {method.metrics.map((m, j) => (
                      <span key={j} className="text-xs px-2 py-0.5 rounded-full bg-muted">{m}</span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <SourcesRow sources={plan.sources} />
    </div>
  );
}
