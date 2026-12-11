'use client';

import { Card, CardContent } from '@/components/ui/card';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { PersonasData } from '@/lib/schemas';

interface PersonaCardProps {
  data: unknown;
}

export function PersonaCard({ data }: PersonaCardProps) {
  const personas = data as PersonasData;
  if (!personas?.personas) return null;

  const personaTexts = personas.personas.map((p) =>
    `${p.name} (${p.age}, ${p.role})\nGoals: ${p.goals.join(', ')}\nFrustrations: ${p.frustrations.join(', ')}\n"${p.quote}"`
  );
  const fullText = personaTexts.join('\n\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Personas</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={personaTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {personas.personas.map((persona, i) => {
          const initials = persona.name
            .split(' ')
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          return (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium">{persona.name}</h4>
                    <p className="text-xs text-muted-foreground">{persona.age} - {persona.role}</p>
                    {persona.demographics && (
                      <p className="text-xs text-muted-foreground mt-0.5">{persona.demographics}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <h5 className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">Goals</h5>
                    <ul className="space-y-0.5">
                      {persona.goals.map((g, j) => (
                        <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                          <span className="text-green-500 mt-0.5">+</span> {g}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h5 className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">Frustrations</h5>
                    <ul className="space-y-0.5">
                      {persona.frustrations.map((f, j) => (
                        <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                          <span className="text-red-500 mt-0.5">-</span> {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {persona.keyScenarios?.length > 0 && (
                    <div>
                      <h5 className="text-xs font-medium mb-1">Key Scenarios</h5>
                      <ul className="space-y-0.5">
                        {persona.keyScenarios.map((s, j) => (
                          <li key={j} className="text-xs text-muted-foreground">{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {persona.quote && (
                    <p className="text-xs italic text-muted-foreground border-l-2 border-primary/20 pl-2 mt-2">
                      &ldquo;{persona.quote}&rdquo;
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <SourcesRow sources={personas.sources} />
    </div>
  );
}
