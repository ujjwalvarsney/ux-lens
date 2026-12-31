'use client';

import type { UIMessage } from 'ai';
import { useRef, useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useChatSession } from './useChatSession';
import { ChatMessages } from './ChatMessages';
import { ChatComposer } from './ChatComposer';

interface ProviderForChat {
  type: string;
  keys: string[];
  model?: string;
  baseUrl?: string;
}

interface ChatInterfaceProps {
  chatId: string;
  provider: ProviderForChat | null;
  systemPrompt: string;
  placeholder?: string;
  privacyMap?: Record<string, string>;
  children?: (helpers: {
    sendMessage: (text: string) => void;
    messages: UIMessage[];
    isLoading: boolean;
  }) => ReactNode;
  onFinish?: () => void;
}

const BOTTOM_THRESHOLD_PX = 80;

export function ChatInterface({
  chatId,
  provider,
  systemPrompt,
  placeholder = 'Message UX Lens...',
  privacyMap,
  children,
  onFinish,
}: ChatInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const { messages, sendMessage, isLoading, error, stop, clearMessages } = useChatSession({
    chatId,
    provider,
    systemPrompt,
    onFinish,
  });

  const handleClear = () => {
    if (!confirm('Clear this conversation? This cannot be undone.')) return;
    clearMessages();
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el && isAtBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom < BOTTOM_THRESHOLD_PX;
    isAtBottomRef.current = atBottom;
    setShowScrollButton(!atBottom);
  };

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    isAtBottomRef.current = true;
    setShowScrollButton(false);
  };

  const noProvider = !provider;

  const handleSend = (text: string) => {
    sendMessage({ text });
  };

  return (
    <div className="flex flex-col h-full relative">
      {messages.length > 0 && (
        <div className="absolute top-3 right-4 z-10">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7 gap-1.5 text-muted-foreground"
            disabled={isLoading}
            onClick={handleClear}
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </Button>
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto"
      >
        <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-6">
          {children?.({ sendMessage: handleSend, messages, isLoading })}
          <ChatMessages messages={messages} isLoading={isLoading} error={error} privacyMap={privacyMap} />
        </div>
      </div>

      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs shadow-md hover:bg-accent"
        >
          <ArrowDown className="h-3 w-3" />
          Scroll to bottom
        </button>
      )}

      <ChatComposer
        isLoading={isLoading}
        noProvider={noProvider}
        placeholder={placeholder}
        onSend={handleSend}
        onStop={stop}
      />
    </div>
  );
}
