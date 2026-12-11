'use client';

import { DefaultChatTransport, type UIMessage } from 'ai';
import { useChat } from '@ai-sdk/react';
import { useRef, useEffect, useMemo, useCallback } from 'react';

interface ProviderForChat {
  type: string;
  keys: string[];
  model?: string;
  baseUrl?: string;
}

interface UseChatSessionOptions {
  chatId: string;
  provider: ProviderForChat | null;
  systemPrompt: string;
  onFinish?: () => void;
}

function loadMessages(key: string): UIMessage[] | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return undefined;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function useChatSession({ chatId, provider, systemPrompt, onFinish }: UseChatSessionOptions) {
  const storageKey = `brd-lens-chat-${chatId}`;
  const initialMessages = useMemo(() => loadMessages(storageKey), [storageKey]);

  const providerRef = useRef(provider);
  const systemPromptRef = useRef(systemPrompt);
  providerRef.current = provider;
  systemPromptRef.current = systemPrompt;

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        body: () => ({
          provider: providerRef.current,
          system: systemPromptRef.current,
        }),
      }),
    []
  );

  const { messages, sendMessage, status, error, stop, setMessages } = useChat({
    id: chatId,
    transport,
    messages: initialMessages,
    onFinish: () => onFinish?.(),
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(messages));
      } catch {}
    }
  }, [messages, storageKey]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  }, [setMessages, storageKey]);

  return { messages, sendMessage, isLoading, error, stop, clearMessages };
}
