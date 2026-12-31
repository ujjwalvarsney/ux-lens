'use client';

import { FileText, HelpCircle, Lightbulb, Search, Layout, Palette, Users, GitBranch, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { SectionType } from '@/lib/types';
import { SECTION_META } from '@/lib/constants';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  FileText, HelpCircle, Lightbulb, Search, Layout, Palette, Users, GitBranch, AlertTriangle,
};

interface FeatureCardsProps {
  onSelect: (section: SectionType) => void;
}

export function FeatureCards({ onSelect }: FeatureCardsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4">
      {SECTION_META.map((section) => {
        const Icon = ICON_MAP[section.icon] || FileText;
        return (
          <Card
            key={section.key}
            className="cursor-pointer transition-[transform,colors] duration-100 active:scale-[0.98] hover:bg-accent/50 hover:border-foreground/20"
            onClick={() => onSelect(section.key)}
          >
            <CardContent className="p-4 text-left">
              <Icon className="h-4 w-4 text-muted-foreground mb-3" strokeWidth={1.5} />
              <h3 className="text-sm font-medium">{section.label}</h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {section.description}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
