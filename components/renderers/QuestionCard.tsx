'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { GreyAreasData } from '@/lib/schemas';

interface QuestionCardProps {
  data: unknown;
}

const PRIORITY_CONFIG = {
  critical: { variant: 'critical' as const, label: 'Critical' },
  important: { variant: 'important' as const, label: 'Important' },
  nice_to_have: { variant: 'nice' as const, label: 'Nice to have' },
};

export function QuestionCard({ data }: QuestionCardProps) {
  const greyAreas = data as GreyAreasData;
  if (!greyAreas?.questions) return null;

  const grouped = {
    critical: greyAreas.questions.filter((q) => q.priority === 'critical'),
    important: greyAreas.questions.filter((q) => q.priority === 'important'),
    nice_to_have: greyAreas.questions.filter((q) => q.priority === 'nice_to_have'),
  };

  const questionTexts = greyAreas.questions.map((q) => `[${q.priority}] ${q.text}\nAsk: ${q.askWho}`);
  const fullText = greyAreas.questions
    .map((q) => `[${q.priority}] ${q.text} (Ask: ${q.askWho})`)
    .join('\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Grey areas & questions</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={questionTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      {(Object.entries(grouped) as [keyof typeof PRIORITY_CONFIG, typeof greyAreas.questions][]).map(
        ([priority, questions]) =>
          questions.length > 0 && (
            <div key={priority} className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Badge variant={PRIORITY_CONFIG[priority].variant}>
                  {PRIORITY_CONFIG[priority].label}
                </Badge>
                <span className="text-muted-foreground text-xs">({questions.length})</span>
              </h4>
              {questions.map((q, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <p className="text-sm font-medium">{q.text}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>Ask: <span className="font-medium text-foreground">{q.askWho}</span></span>
                    </div>
                    {q.context && (
                      <p className="mt-2 text-xs text-muted-foreground">{q.context}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )
      )}

      <SourcesRow sources={greyAreas.sources} />
    </div>
  );
}
