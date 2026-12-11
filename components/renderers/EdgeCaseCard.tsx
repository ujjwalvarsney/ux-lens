'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { EdgeCasesData } from '@/lib/schemas';

interface EdgeCaseCardProps {
  data: unknown;
}

const SEVERITY_VARIANT = {
  high: 'critical' as const,
  medium: 'important' as const,
  low: 'nice' as const,
};

export function EdgeCaseCard({ data }: EdgeCaseCardProps) {
  const edgeCases = data as EdgeCasesData;
  if (!edgeCases?.categories) return null;

  const edgeCaseTexts = edgeCases.categories.flatMap((cat) =>
    cat.items.map((item) => `[${cat.name}] ${item.description}\nSeverity: ${item.severity}\nFix: ${item.recommendation}`)
  );
  const fullText = edgeCases.categories
    .map((cat) =>
      `${cat.name}\n${cat.items.map((item) => `  [${item.severity}] ${item.description} - ${item.recommendation}`).join('\n')}`
    )
    .join('\n\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Edge cases</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={edgeCaseTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      {edgeCases.categories.map((category, i) => (
        <Card key={i}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{category.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {category.items.map((item, j) => (
                <div key={j} className="flex items-start gap-3 text-sm">
                  <Badge variant={SEVERITY_VARIANT[item.severity]} className="shrink-0 mt-0.5">
                    {item.severity}
                  </Badge>
                  <div className="min-w-0">
                    <p className="text-sm">{item.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Suggestion: {item.recommendation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      <SourcesRow sources={edgeCases.sources} />
    </div>
  );
}
