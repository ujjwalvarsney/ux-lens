'use client';

import { useState } from 'react';
import { Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface ChatComposerProps {
  isLoading: boolean;
  noProvider: boolean;
  placeholder?: string;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function ChatComposer({ isLoading, noProvider, placeholder, onSend, onStop }: ChatComposerProps) {
  const [inputValue, setInputValue] = useState('');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isLoading && !noProvider) {
      onSend(inputValue);
      setInputValue('');
    }
  };

  return (
    <div className="p-3 shrink-0">
      <form
        onSubmit={handleFormSubmit}
        className="max-w-3xl w-full mx-auto flex items-center gap-2 rounded-2xl bg-muted px-3 py-1.5 focus-within:bg-accent transition-colors"
      >
        <Textarea
          rows={1}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={noProvider ? 'Configure an AI provider in Settings first' : placeholder}
          disabled={isLoading || noProvider}
          maxRows={8}
          className="flex-1 py-1.5 leading-6"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleFormSubmit(e as unknown as React.FormEvent);
            }
          }}
        />
        {isLoading ? (
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="rounded-xl h-9 w-9 shrink-0"
            onClick={onStop}
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            className="rounded-xl h-9 w-9 shrink-0"
            disabled={!inputValue.trim() || noProvider}
          >
            <Send className="h-4 w-4" />
          </Button>
        )}
      </form>
    </div>
  );
}
