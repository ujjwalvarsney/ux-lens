'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseFile } from '@/lib/parsers';

interface BrdInputProps {
  onSubmit: (text: string, fileName?: string) => void;
}

export function BrdInput({ onSubmit }: BrdInputProps) {
  const [text, setText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setIsProcessing(true);
    setError(null);
    try {
      const result = await parseFile(file);
      onSubmit(result.text, result.fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse file');
      setIsProcessing(false);
    }
  }, [onSubmit]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleSubmit = useCallback(() => {
    if (text.trim()) {
      onSubmit(text.trim());
    }
  }, [text, onSubmit]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && text.trim()) {
      handleSubmit();
    }
  }, [text, handleSubmit]);

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div
        className={`relative rounded-xl border transition-colors duration-150 ${
          isDragging
            ? 'bg-accent border-foreground/25'
            : 'bg-card border-border hover:border-foreground/15'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {/* Signature drafting registration ticks */}
        <span className="pointer-events-none absolute top-2 left-2 h-2 w-2 border-t border-l border-foreground/20" />
        <span className="pointer-events-none absolute top-2 right-2 h-2 w-2 border-t border-r border-foreground/20" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-foreground/20" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 border-b border-r border-foreground/20" />

        {isDragging && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-accent/90 z-10">
            <div className="flex flex-col items-center gap-2 text-foreground">
              <Upload className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-sm font-medium">Drop BRD file</span>
            </div>
          </div>
        )}

        <textarea
          className="w-full min-h-48 p-6 bg-transparent resize-none focus:outline-none text-sm leading-6 placeholder:text-muted-foreground/70"
          placeholder="Paste a Business Requirements Document, or drop a PDF, DOCX, or TXT file"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          disabled={isProcessing}
        />

        <div className="flex items-center justify-between px-4 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground hover:text-foreground"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
            >
              <FileText className="h-4 w-4" strokeWidth={1.5} />
              Attach file
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={handleFileSelect}
            />
            {text && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {text.split(/\s+/).filter(Boolean).length} words
              </span>
            )}
          </div>

          <Button
            onClick={handleSubmit}
            disabled={!text.trim() || isProcessing}
            className="gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                Processing
              </>
            ) : (
              <>
                Analyze
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <p className="mt-2 text-sm text-destructive text-center">{error}</p>
      )}

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Stored locally in your browser
      </p>
    </div>
  );
}
