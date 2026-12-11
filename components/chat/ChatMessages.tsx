'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Loader2, AlertCircle } from 'lucide-react';
import { CopyButton } from '@/components/ui/CopyButton';
import type { UIMessage } from 'ai';

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('');
}

interface ChatMessagesProps {
  messages: UIMessage[];
  isLoading: boolean;
  error?: Error | null;
}

export function ChatMessages({ messages, isLoading, error }: ChatMessagesProps) {
  return (
    <>
      {messages.map((message) =>
        message.role === 'user' ? (
          <div key={message.id} className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-md bg-secondary text-secondary-foreground px-4 py-2.5">
              <p className="text-sm whitespace-pre-wrap">{getMessageText(message)}</p>
            </div>
          </div>
        ) : (
          <div key={message.id} className="group">
            <div className="prose prose-sm dark:prose-invert max-w-none leading-relaxed prose-p:my-3 prose-li:my-1 prose-headings:mt-6 prose-headings:mb-3 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {getMessageText(message)}
              </ReactMarkdown>
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity -ml-2 mt-1">
              <CopyButton text={getMessageText(message)} />
            </div>
          </div>
        )
      )}

      {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error.message || 'Something went wrong. Please try again.'}</span>
        </div>
      )}
    </>
  );
}
