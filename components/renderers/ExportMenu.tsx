'use client';

import { useState } from 'react';
import { Download, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { copyAsFigJamStickies, copyAsFigmaSVG, copyAsFigmaText } from '@/lib/figma-export';

interface ExportMenuProps {
  figJamItems?: string[];
  figmaSvg?: string;
  figmaText?: string;
}

export function ExportMenu({ figJamItems, figmaSvg, figmaText }: ExportMenuProps) {
  const [copied, setCopied] = useState<'figjam' | 'figma' | null>(null);

  if (!figJamItems?.length && !figmaSvg && !figmaText) return null;

  const flash = (key: 'figjam' | 'figma') => {
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-xs h-7">
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {Boolean(figJamItems?.length) && (
          <DropdownMenuItem
            onClick={async () => {
              await copyAsFigJamStickies(figJamItems!);
              flash('figjam');
            }}
          >
            {copied === 'figjam' ? <Check className="h-3.5 w-3.5" /> : null}
            Copy to FigJam
          </DropdownMenuItem>
        )}
        {figmaSvg && (
          <DropdownMenuItem
            onClick={async () => {
              await copyAsFigmaSVG(figmaSvg);
              flash('figma');
            }}
          >
            {copied === 'figma' ? <Check className="h-3.5 w-3.5" /> : null}
            Copy to Figma
          </DropdownMenuItem>
        )}
        {!figmaSvg && figmaText && (
          <DropdownMenuItem
            onClick={async () => {
              await copyAsFigmaText(figmaText);
              flash('figma');
            }}
          >
            {copied === 'figma' ? <Check className="h-3.5 w-3.5" /> : null}
            Copy to Figma
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
