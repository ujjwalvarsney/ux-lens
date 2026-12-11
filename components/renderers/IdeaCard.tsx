'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { BrainstormData } from '@/lib/schemas';

interface IdeaCardProps {
  data: unknown;
}

const EFFORT_VARIANT = {
  low: 'nice' as const,
  medium: 'medium' as const,
  high: 'high' as const,
};

export function IdeaCard({ data }: IdeaCardProps) {
  const brainstorm = data as BrainstormData;
  if (!brainstorm?.ideas) return null;

  const ideaTexts = brainstorm.ideas.map((idea) =>
    `${idea.title}\n${idea.description}\nCategory: ${idea.category} | Effort: ${idea.effort}${idea.precedent ? `\ne.g., ${idea.precedent.name}` : ''}`
  );
  const fullText = ideaTexts.join('\n\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Brainstorm ideas</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={ideaTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {brainstorm.ideas.map((idea, i) => (
          <Card key={i} className="hover:shadow-sm transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-medium">{idea.title}</h4>
                <Badge variant={EFFORT_VARIANT[idea.effort]} className="shrink-0">
                  {idea.effort}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{idea.description}</p>
              <div className="flex items-center gap-2 mt-3">
                <Badge variant="outline" className="text-xs">{idea.category}</Badge>
                {idea.precedent && (
                  idea.precedent.source ? (
                    <a
                      href={idea.precedent.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary underline underline-offset-2 hover:no-underline"
                      title={idea.precedent.source.title}
                    >
                      e.g., {idea.precedent.name}
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">e.g., {idea.precedent.name}</span>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <SourcesRow sources={brainstorm.sources} />
    </div>
  );
}
