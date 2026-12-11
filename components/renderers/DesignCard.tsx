'use client';

import { useState } from 'react';
import { Check, Figma } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import { buildFigmaDesignPackage } from '@/lib/figma-design-export';
import type { DesignSystemData } from '@/lib/schemas';

function CopyForFigmaButton({ design }: { design: DesignSystemData }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(buildFigmaDesignPackage(design));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant="ghost" size="sm" className="text-xs h-7 gap-1.5" onClick={handleCopy}>
      {copied ? <Check className="h-3.5 w-3.5" /> : <Figma className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : 'Copy for Figma'}
    </Button>
  );
}

interface DesignCardProps {
  data: unknown;
}

export function DesignCard({ data }: DesignCardProps) {
  const design = data as DesignSystemData;
  if (!design) return null;

  const fullText = [
    'DESIGN SYSTEM OVERVIEW',
    design.overview,
    '',
    'COLORS',
    design.colors?.primary?.length > 0 && [
      'Primary:',
      ...design.colors.primary.map((c) => `  ${c.name}: ${c.hex} - ${c.usage}`),
    ].join('\n'),
    design.colors?.neutral?.length > 0 && [
      'Neutral:',
      ...design.colors.neutral.map((c) => `  ${c.name}: ${c.hex} - ${c.usage}`),
    ].join('\n'),
    design.colors?.semantic?.length > 0 && [
      'Semantic:',
      ...design.colors.semantic.map((c) => `  ${c.name}: ${c.hex} - ${c.usage}`),
    ].join('\n'),
    '',
    'TYPOGRAPHY',
    design.typography?.fontFamily && [
      `Primary: ${design.typography.fontFamily.primary}`,
      `Monospace: ${design.typography.fontFamily.monospace}`,
    ].join('\n'),
    design.typography?.scales?.length > 0 && [
      'Scales:',
      ...design.typography.scales.map((s) =>
        `  ${s.name}: ${s.fontSize} / ${s.lineHeight} / ${s.fontWeight} - ${s.usage}`
      ),
    ].join('\n'),
    '',
    'SPACING',
    design.spacing?.scale?.length > 0 && [
      ...design.spacing.scale.map((s) => `  ${s.name}: ${s.value} - ${s.usage}`),
    ].join('\n'),
    '',
    'COMPONENTS',
    design.components?.length > 0 && [
      ...design.components.map((c) => [
        `${c.name}: ${c.description}`,
        c.variants && c.variants.length > 0 && `  Variants: ${c.variants.map((v) => v.name).join(', ')}`,
        c.states?.length > 0 && `  States: ${c.states.join(', ')}`,
        c.accessibility && `  Accessibility: ${c.accessibility}`,
      ].filter(Boolean).join('\n')),
    ].join('\n'),
    '',
    'DESIGN RATIONALE',
    design.rationale?.colorChoices && `Colors: ${design.rationale.colorChoices}`,
    design.rationale?.typographyChoices && `Typography: ${design.rationale.typographyChoices}`,
    design.rationale?.spacingRationale && `Spacing: ${design.rationale.spacingRationale}`,
  ].filter(Boolean).join('\n');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Design system</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={[fullText]} figmaText={fullText} />
          <CopyForFigmaButton design={design} />
          <CopyButton text={fullText} />
        </div>
      </div>

      {design.overview && (
        <Card>
          <CardContent className="p-4">
            <h4 className="text-sm font-medium mb-2">Overview</h4>
            <p className="text-sm text-muted-foreground">{design.overview}</p>
          </CardContent>
        </Card>
      )}

      {design.colors && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Color Palette</h4>

          {design.colors.primary?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Primary Colors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {design.colors.primary.map((color, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded border border-border shrink-0 mt-1"
                      style={{ backgroundColor: color.hex }}
                      title={color.hex}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{color.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">{color.hex}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{color.usage}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {design.colors.neutral?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Neutral Colors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {design.colors.neutral.map((color, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded border border-border shrink-0 mt-1"
                      style={{ backgroundColor: color.hex }}
                      title={color.hex}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{color.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">{color.hex}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{color.usage}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {design.colors.semantic?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Semantic Colors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {design.colors.semantic.map((color, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded border border-border shrink-0 mt-1"
                      style={{ backgroundColor: color.hex }}
                      title={color.hex}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{color.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">{color.hex}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{color.usage}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {design.typography && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Typography</h4>

          {design.typography.fontFamily && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Primary Font</span>
                  <p className="text-sm font-mono">{design.typography.fontFamily.primary}</p>
                </div>
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Monospace Font</span>
                  <p className="text-sm font-mono">{design.typography.fontFamily.monospace}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {design.typography.scales?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Scales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {design.typography.scales.map((scale, i) => (
                  <div key={i} className="pb-3 border-b last:border-0 last:pb-0">
                    <h5 className="text-sm font-medium">{scale.name}</h5>
                    <div className="grid grid-cols-2 gap-2 mt-2 text-xs text-muted-foreground">
                      <span>Size: <span className="text-foreground">{scale.fontSize}</span></span>
                      <span>Weight: <span className="text-foreground">{scale.fontWeight}</span></span>
                      <span>Line Height: <span className="text-foreground">{scale.lineHeight}</span></span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">{scale.usage}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {design.spacing?.scale?.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Spacing Scale</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {design.spacing.scale.map((space, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="font-medium">{space.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-xs">{space.value}</span>
                  <div className="bg-muted rounded" style={{ width: space.value, height: '4px' }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {design.components?.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Components</h4>
          {design.components.map((component, i) => (
            <Card key={i}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{component.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{component.description}</p>

                {component.variants && component.variants.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Variants</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {component.variants.map((variant, j) => (
                        <Badge key={j} variant="secondary" className="text-xs">
                          {variant.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {component.states?.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">States</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {component.states.map((state, j) => (
                        <Badge key={j} variant="outline" className="text-xs">
                          {state}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {component.accessibility && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Accessibility</span>
                    <p className="text-xs text-muted-foreground mt-1">{component.accessibility}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {design.rationale && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Design Rationale</h4>
          {design.rationale.colorChoices && (
            <Card>
              <CardContent className="p-4">
                <span className="text-xs font-medium text-muted-foreground">Color Choices</span>
                <p className="text-sm text-muted-foreground mt-1">{design.rationale.colorChoices}</p>
              </CardContent>
            </Card>
          )}
          {design.rationale.typographyChoices && (
            <Card>
              <CardContent className="p-4">
                <span className="text-xs font-medium text-muted-foreground">Typography Choices</span>
                <p className="text-sm text-muted-foreground mt-1">{design.rationale.typographyChoices}</p>
              </CardContent>
            </Card>
          )}
          {design.rationale.spacingRationale && (
            <Card>
              <CardContent className="p-4">
                <span className="text-xs font-medium text-muted-foreground">Spacing Rationale</span>
                <p className="text-sm text-muted-foreground mt-1">{design.rationale.spacingRationale}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {design.sources && <SourcesRow sources={design.sources} />}
    </div>
  );
}
