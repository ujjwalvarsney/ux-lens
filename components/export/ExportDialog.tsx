'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Project, ExportMode, ExportFormat, SECTION_TYPES } from '@/lib/types';
import { SECTION_META } from '@/lib/constants';
import { useExport } from '@/hooks/useExport';

interface ExportDialogProps {
  project: Project;
}

export function ExportDialog({ project }: ExportDialogProps) {
  const [mode, setMode] = useState<ExportMode>('full');
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [open, setOpen] = useState(false);
  const { downloadMarkdown, downloadPDF } = useExport();

  const completedSections = SECTION_TYPES.filter(
    (s) => project.sections[s]?.status === 'done'
  );

  const handleExport = () => {
    if (format === 'markdown') {
      downloadMarkdown(project, mode);
    } else {
      downloadPDF(project, mode);
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export analysis</DialogTitle>
          <DialogDescription className="tabular-nums">
            {completedSections.length} of {SECTION_TYPES.length} sections completed
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Export mode</label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { value: 'stakeholder', label: 'Stakeholder', desc: 'Summary + Questions + Risks' },
                { value: 'design', label: 'Design', desc: 'Personas + Flows + Layouts' },
                { value: 'full', label: 'Full', desc: 'All completed sections' },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setMode(opt.value)}
                  className={`p-3 rounded-lg border text-left text-sm transition-colors ${
                    mode === opt.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-muted-foreground/30'
                  }`}
                >
                  <div className="font-medium">{opt.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Format</label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { value: 'markdown', label: 'Markdown (.md)' },
                { value: 'pdf', label: 'PDF (Print)' },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFormat(opt.value)}
                  className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                    format === opt.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-muted-foreground/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Included sections</label>
            <div className="flex flex-wrap gap-1.5">
              {completedSections.map((s) => {
                const meta = SECTION_META.find((m) => m.key === s);
                return (
                  <span key={s} className="text-xs px-2 py-1 rounded-full bg-muted">
                    {meta?.label || s}
                  </span>
                );
              })}
              {completedSections.length === 0 && (
                <span className="text-xs text-muted-foreground">No sections completed yet</span>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleExport} disabled={completedSections.length === 0}>
            <Download className="h-4 w-4 mr-2" strokeWidth={1.5} />
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
