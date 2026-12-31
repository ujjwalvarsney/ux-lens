'use client';

import { useState, useMemo } from 'react';
import { ShieldCheck, Plus, X, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  scanSensitive,
  maskText,
  CATEGORY_LABELS,
  type DetectedSensitiveItem,
  type PrivacyCategory,
} from '@/lib/privacy-vault';

interface PrivacyCheckDialogProps {
  open: boolean;
  brdText: string;
  fileName?: string;
  onCancel: () => void;
  onConfirm: (result: { maskedBrdText?: string; privacyMap?: Record<string, string> }) => void;
}

export function PrivacyCheckDialog({
  open,
  brdText,
  fileName,
  onCancel,
  onConfirm,
}: PrivacyCheckDialogProps) {
  const initialDetected = useMemo(() => (open ? scanSensitive(brdText) : []), [open, brdText]);
  const [deselected, setDeselected] = useState<Set<string>>(new Set());
  const [customTerms, setCustomTerms] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');

  const items: DetectedSensitiveItem[] = useMemo(() => {
    const base = initialDetected.map((item) => ({
      ...item,
      selected: !deselected.has(item.value),
    }));
    const custom: DetectedSensitiveItem[] = customTerms.map((term) => ({
      value: term,
      category: 'custom',
      count: 1,
      selected: !deselected.has(term),
    }));
    return [...custom, ...base];
  }, [initialDetected, customTerms, deselected]);

  const selectedCount = items.filter((i) => i.selected).length;

  const toggleItem = (value: string) => {
    setDeselected((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  };

  const addCustomTerm = () => {
    const term = customInput.trim();
    if (!term) return;
    if (!customTerms.some((t) => t.toLowerCase() === term.toLowerCase())) {
      setCustomTerms((prev) => [term, ...prev]);
    }
    setCustomInput('');
  };

  const removeCustomTerm = (term: string) => {
    setCustomTerms((prev) => prev.filter((t) => t !== term));
    setDeselected((prev) => {
      const next = new Set(prev);
      next.delete(term);
      return next;
    });
  };

  const handleMaskAndContinue = () => {
    const toMask: Array<{ value: string; category: PrivacyCategory }> = items
      .filter((i) => i.selected)
      .map((i) => ({ value: i.value, category: i.category }));

    if (toMask.length === 0) {
      onConfirm({});
      return;
    }

    const { maskedText, privacyMap } = maskText(brdText, toMask);
    if (Object.keys(privacyMap).length === 0) {
      onConfirm({});
      return;
    }

    onConfirm({ maskedBrdText: maskedText, privacyMap });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onCancel(); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="h-4 w-4 text-foreground" strokeWidth={1.5} />
            <DialogTitle className="text-base font-medium">
              Privacy check before analyzing
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs leading-5">
            {fileName ? `${fileName} was scanned` : 'Your BRD was scanned'} locally in your
            browser. Checked values are swapped with placeholders before anything is sent to a
            cloud model, then restored automatically on your screen.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Add custom sensitive terms (company names, codenames, people) */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">
              Hide company names, people, or internal terms
            </label>
            <div className="flex gap-2">
              <Input
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTerm();
                  }
                }}
                placeholder="e.g. Acme Corp, Project Atlas"
                className="h-9 text-sm"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addCustomTerm}
                disabled={!customInput.trim()}
                className="h-9 px-3 gap-1 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                Add
              </Button>
            </div>
          </div>

          {/* Detected items list */}
          <div className="rounded-lg border border-border bg-background/40 max-h-60 overflow-y-auto divide-y divide-border">
            {items.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                No emails, phone numbers, URLs, IPs, or financial amounts detected.
                Add any custom names above if needed.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={`${item.category}-${item.value}`}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-accent/40 transition-colors"
                >
                  <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => toggleItem(item.value)}
                      className="rounded border-border accent-foreground"
                    />
                    <span className="truncate text-foreground text-xs">{item.value}</span>
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-muted-foreground px-1.5 py-0.5 rounded bg-secondary">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    {item.category === 'custom' && (
                      <button
                        type="button"
                        onClick={() => removeCustomTerm(item.value)}
                        className="text-muted-foreground hover:text-foreground"
                        aria-label={`Remove ${item.value}`}
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onConfirm({})}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Skip masking
            </Button>
            <Button
              type="button"
              onClick={handleMaskAndContinue}
              className="h-9 px-4 gap-2 text-xs"
            >
              {selectedCount > 0 ? `Mask ${selectedCount} & continue` : 'Continue'}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
