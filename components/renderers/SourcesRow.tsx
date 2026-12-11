'use client';

import { Search } from 'lucide-react';
import type { SourceData } from '@/lib/schemas';

interface SourcesRowProps {
  sources?: SourceData[];
}

export function SourcesRow({ sources }: SourcesRowProps) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <Search className="h-3 w-3" />
        Grounded with:
      </span>
      {sources.map((source, i) => (
        <a
          key={i}
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-primary underline underline-offset-2 hover:no-underline"
        >
          {source.title}
        </a>
      ))}
    </div>
  );
}
