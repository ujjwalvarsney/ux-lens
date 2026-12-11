'use client';

import { Loader2, Rows3, Image as ImageIcon, User as UserIcon, Table as TableIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { LayoutsData } from '@/lib/schemas';

interface LayoutCardProps {
  data: unknown;
  onGenerateDummyContent?: (screenIndex: number, optionIndex: number) => void;
  dummyContentPendingKey?: string | null;
}

type WireframeElementData = { type: string; label: string };

function WireframeElement({ element }: { element: WireframeElementData }) {
  const { type, label } = element;

  switch (type) {
    case 'heading':
      return <div className="text-xs font-semibold truncate">{label}</div>;

    case 'text':
      return <div className="text-[10px] text-muted-foreground leading-snug">{label}</div>;

    case 'button':
      return (
        <div className="inline-flex items-center rounded-md bg-foreground/80 text-background text-[10px] font-medium px-2 py-1 truncate max-w-full">
          {label}
        </div>
      );

    case 'input':
      return (
        <div className="rounded border border-dashed border-foreground/30 text-[10px] text-muted-foreground px-2 py-1 bg-background/50 truncate">
          {label}
        </div>
      );

    case 'image':
      return (
        <div className="flex items-center gap-1 rounded bg-foreground/10 text-[9px] text-muted-foreground px-2 py-1.5 truncate">
          <ImageIcon className="h-3 w-3 shrink-0" />
          <span className="truncate">{label}</span>
        </div>
      );

    case 'avatar':
      return (
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-4 rounded-full bg-foreground/20 flex items-center justify-center shrink-0">
            <UserIcon className="h-2.5 w-2.5" />
          </div>
          <span className="text-[9px] text-muted-foreground truncate">{label}</span>
        </div>
      );

    case 'table':
      return (
        <div className="rounded border border-foreground/20 px-2 py-1.5 space-y-1">
          <div className="flex items-center gap-1 text-[9px] text-muted-foreground truncate">
            <TableIcon className="h-3 w-3 shrink-0" />
            <span className="truncate">{label}</span>
          </div>
          <div className="space-y-0.5">
            {[0, 1, 2].map((k) => (
              <div key={k} className="h-1 rounded-sm bg-foreground/10 w-full" />
            ))}
          </div>
        </div>
      );

    case 'list':
      return (
        <div className="space-y-1">
          <div className="space-y-0.5">
            {[0, 1, 2].map((k) => (
              <div key={k} className="flex items-center gap-1">
                <div className="h-1 w-1 rounded-full bg-foreground/40 shrink-0" />
                <div className="h-1.5 rounded-sm bg-foreground/15" style={{ width: `${70 - k * 12}%` }} />
              </div>
            ))}
          </div>
          <div className="text-[9px] text-muted-foreground truncate">{label}</div>
        </div>
      );

    case 'card':
      return (
        <div className="rounded border border-foreground/20 p-1.5 space-y-1">
          <div className="h-1.5 w-1/2 rounded-sm bg-foreground/30" />
          <div className="h-1 w-3/4 rounded-sm bg-foreground/10" />
          <div className="text-[9px] text-muted-foreground truncate">{label}</div>
        </div>
      );

    case 'icon':
      return (
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm bg-foreground/20 shrink-0" />
          <span className="text-[9px] text-muted-foreground truncate">{label}</span>
        </div>
      );

    case 'divider':
      return <div className="h-px bg-border w-full my-0.5" title={label} />;

    default:
      return <div className="text-[10px] text-muted-foreground truncate">{label}</div>;
  }
}

export function LayoutCard({ data, onGenerateDummyContent, dummyContentPendingKey }: LayoutCardProps) {
  const layouts = data as LayoutsData;
  if (!layouts?.screens) return null;

  const fullText = layouts.screens
    .map((screen) =>
      `${screen.screenName}\n${screen.options.map((o) => `  ${o.name}: ${o.description}\n  Best for: ${o.bestFor}\n  Used by: ${o.usedBy.map((u) => u.name).join(', ')}`).join('\n')}`
    )
    .join('\n\n');

  const optionTexts = layouts.screens.flatMap((screen) =>
    screen.options.map((o) => `${screen.screenName} - ${o.name}\n${o.description}\nBest for: ${o.bestFor}`)
  );

  const palette = [
    'bg-blue-500/10 border-blue-500/20',
    'bg-violet-500/10 border-violet-500/20',
    'bg-emerald-500/10 border-emerald-500/20',
    'bg-amber-500/10 border-amber-500/20',
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Layout suggestions</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={optionTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      {layouts.screens.map((screen, i) => (
        <div key={i} className="space-y-3">
          <h4 className="text-sm font-medium">Screen: {screen.screenName}</h4>
          <div className="grid grid-cols-1 gap-3">
            {screen.options.map((option, j) => {
              const pendingKey = `${i}-${j}`;
              const isPending = dummyContentPendingKey === pendingKey;

              return (
                <Card key={j}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{option.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground">{option.description}</p>

                    {option.rows?.length > 0 && (
                      <div className="space-y-1.5 bg-muted/40 p-2 rounded-md">
                        {option.rows.map((row, r) => (
                          <div key={r} className="flex gap-1.5 items-start">
                            {row.blocks.map((block, b) => (
                              <div
                                key={b}
                                style={{ flex: block.widthFraction }}
                                className={`rounded border p-1.5 space-y-1.5 min-w-0 ${palette[(r + b) % palette.length]}`}
                              >
                                <div className="font-mono text-[11px] font-medium text-muted-foreground truncate">
                                  {block.label}
                                </div>
                                <div className="space-y-1">
                                  {block.elements?.map((el, e) => (
                                    <WireframeElement key={e} element={el} />
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-xs">
                      <span className="font-medium">Best for: </span>
                      <span className="text-muted-foreground">{option.bestFor}</span>
                    </div>

                    {option.usedBy?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {option.usedBy.map((app, k) =>
                          app.source ? (
                            <a
                              key={k}
                              href={app.source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={app.source.title}
                            >
                              <Badge variant="outline" className="text-xs underline underline-offset-2 hover:no-underline">
                                {app.name}
                              </Badge>
                            </a>
                          ) : (
                            <Badge key={k} variant="outline" className="text-xs">{app.name}</Badge>
                          )
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="font-medium text-green-600 dark:text-green-400">Pros</span>
                        <ul className="mt-1 space-y-0.5 text-muted-foreground">
                          {option.pros?.map((p, k) => <li key={k}>+ {p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium text-red-600 dark:text-red-400">Cons</span>
                        <ul className="mt-1 space-y-0.5 text-muted-foreground">
                          {option.cons?.map((c, k) => <li key={k}>- {c}</li>)}
                        </ul>
                      </div>
                    </div>

                    {onGenerateDummyContent && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-7 gap-1.5"
                        disabled={isPending}
                        onClick={() => onGenerateDummyContent(i, j)}
                      >
                        {isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                        ) : (
                          <Rows3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        )}
                        Generate dummy content
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <SourcesRow sources={screen.sources} />
        </div>
      ))}
    </div>
  );
}
