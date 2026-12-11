'use client';

import { useState, useMemo } from 'react';
import { diffWords } from 'diff';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CopyButton } from '@/components/ui/CopyButton';
import { Project } from '@/lib/types';

interface BrdViewerDialogProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateBrd: (newText: string) => void;
}

export function BrdViewerDialog({ project, open, onOpenChange, onUpdateBrd }: BrdViewerDialogProps) {
  const [mode, setMode] = useState<'view' | 'edit' | 'diff'>('view');
  const [editValue, setEditValue] = useState('');

  const lastRevision = project.brdHistory?.[project.brdHistory.length - 1];

  const diffParts = useMemo(() => {
    if (mode !== 'diff' || !lastRevision) return null;
    return diffWords(lastRevision.text, project.brdText);
  }, [mode, lastRevision, project.brdText]);

  const handleStartReplace = () => {
    setEditValue('');
    setMode('edit');
  };

  const handleSaveReplace = () => {
    if (!editValue.trim()) return;
    onUpdateBrd(editValue.trim());
    setMode('view');
  };

  const handleClose = (next: boolean) => {
    if (!next) setMode('view');
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {mode === 'edit' ? 'Replace BRD' : mode === 'diff' ? 'What changed' : 'Business Requirements Document'}
          </DialogTitle>
        </DialogHeader>

        {mode === 'view' && (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{project.brdText.split(/\s+/).filter(Boolean).length} words</span>
              <div className="flex items-center gap-2">
                {lastRevision && (
                  <Button variant="ghost" size="sm" onClick={() => setMode('diff')}>
                    View last change
                  </Button>
                )}
                <CopyButton text={project.brdText} />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap">
              {project.brdText}
            </div>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={handleStartReplace}>
                Replace with updated version
              </Button>
            </div>
          </>
        )}

        {mode === 'edit' && (
          <>
            <p className="text-xs text-muted-foreground">
              Paste the updated document. Sections you've already generated will be flagged as possibly outdated so you know what to review.
            </p>
            <Textarea
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              placeholder="Paste the updated BRD text here..."
              className="flex-1 min-h-[300px] bg-muted rounded-lg p-4 resize-none"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setMode('view')}>Cancel</Button>
              <Button size="sm" onClick={handleSaveReplace} disabled={!editValue.trim()}>
                Save new version
              </Button>
            </div>
          </>
        )}

        {mode === 'diff' && diffParts && (
          <>
            <p className="text-xs text-muted-foreground">
              Compared to the version saved {new Date(lastRevision!.savedAt).toLocaleString()}
            </p>
            <div className="flex-1 overflow-y-auto rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap leading-relaxed">
              {diffParts.map((part, i) => (
                <span
                  key={i}
                  className={
                    part.added
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                      : part.removed
                      ? 'bg-rose-500/20 text-rose-700 dark:text-rose-400 line-through'
                      : undefined
                  }
                >
                  {part.value}
                </span>
              ))}
            </div>
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => setMode('view')}>Back</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
