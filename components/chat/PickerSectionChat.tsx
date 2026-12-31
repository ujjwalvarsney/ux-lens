'use client';

import { useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { useObject } from '@ai-sdk/react';
import { Project, SectionType } from '@/lib/types';
import { SECTION_META } from '@/lib/constants';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight, Loader2, AlertCircle, AlertTriangle, ArrowDown, Plus, RotateCcw } from 'lucide-react';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { useSearchProvider } from '@/hooks/useSearchProvider';
import { useGenerationPhase } from '@/hooks/useGenerationPhase';
import { buildDocumentContext } from '@/lib/prompts';
import { GENERATION_FAILED_MESSAGE, toReadableErrorMessage } from '@/lib/errors';
import { useChatSession } from './useChatSession';
import { ChatMessages } from './ChatMessages';
import { ChatComposer } from './ChatComposer';
import { GenerationChecklist } from './GenerationChecklist';
import { SECTION_RENDERERS } from '@/lib/section-renderers';

interface SuggestedItem {
  name: string;
  description: string;
}

interface PickerSectionChatProps {
  project: Project;
  sectionType: SectionType;
  itemNoun: { singular: string; plural: string };
  suggestSchemaKey: string;
  itemSchemaKey: string;
  getItemKey: (item: unknown) => string;
  getExistingItems: (data: unknown) => unknown[];
  wrapItems: (items: unknown[]) => unknown;
  onSectionUpdate: (sectionType: SectionType, data: unknown) => void;
  onSectionGenerating: (sectionType: SectionType) => void;
  onSectionError: (sectionType: SectionType, hadData: boolean) => void;
  onSectionClear: (sectionType: SectionType) => void;
  onFullReset: () => void;
  completedSections: Record<string, unknown>;
  provider: { type: string; keys: string[]; model?: string; baseUrl?: string } | null;
}

const BOTTOM_THRESHOLD_PX = 80;

function mergeItems(
  existing: unknown[],
  incoming: unknown[],
  getItemKey: (item: unknown) => string
): unknown[] {
  const byKey = new Map(existing.map((item) => [getItemKey(item), item]));
  for (const item of incoming) byKey.set(getItemKey(item), item);
  const order = existing.map(getItemKey);
  for (const item of incoming) {
    const key = getItemKey(item);
    if (!order.includes(key)) order.push(key);
  }
  return order.map((key) => byKey.get(key)!);
}

export function PickerSectionChat({
  project,
  sectionType,
  itemNoun,
  suggestSchemaKey,
  itemSchemaKey,
  getItemKey,
  getExistingItems,
  wrapItems,
  onSectionUpdate,
  onSectionGenerating,
  onSectionError,
  onSectionClear,
  onFullReset,
  completedSections,
  provider,
}: PickerSectionChatProps) {
  const meta = SECTION_META.find((s) => s.key === sectionType)!;
  const { value: customInstructions } = useCustomInstructions();
  const { value: searchProvider } = useSearchProvider();
  const {
    phase, elapsedSeconds, lastFindings, lastResearchSeconds,
    runResearchIfNeeded, startGeneratingPhase, stopPhase,
  } = useGenerationPhase();
  const section = project.sections[sectionType];
  const existingItems = useMemo(() => getExistingItems(section?.data), [section?.data, getExistingItems]);
  const hasData = existingItems.length > 0;
  const Renderer = SECTION_RENDERERS[sectionType];

  const scrollRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [regeneratingItem, setRegeneratingItem] = useState<string | null>(null);
  const [queueProgress, setQueueProgress] = useState<{ index: number; total: number } | null>(null);

  const itemQueueRef = useRef<SuggestedItem[]>([]);
  const mergedItemsRef = useRef<unknown[]>(existingItems);

  const systemPrompt = useMemo(() => {
    const documentContext = buildDocumentContext(
      project.maskedBrdText || project.brdText,
      completedSections,
      project.privacyMap
    );
    const outputPreferences = customInstructions.trim()
      ? `\n\nThe user has set these output preferences - always follow them:\n${customInstructions.trim()}`
      : '';
    return `${documentContext}

You are a senior UX design assistant. You are currently helping with the "${meta.label}" section.

${meta.systemPrompt}

Important guidelines:
- Use simple, non-technical language
- Be specific and actionable
- Reference the BRD content directly
- If other sections have been completed, cross-reference them for consistency${outputPreferences}`;
  }, [meta, project.maskedBrdText, project.brdText, project.privacyMap, completedSections, customInstructions]);

  const {
    submit: submitSuggestions,
    object: suggestionsObject,
    isLoading: isSuggesting,
    error: suggestError,
  } = useObject({
    api: '/api/generate',
    schema: z.object({ items: z.array(z.object({ name: z.string(), description: z.string() })) }),
  });

  const suggestions = useMemo(
    () =>
      (suggestionsObject?.items ?? []).filter(
        (s): s is SuggestedItem => Boolean(s?.name && s?.description)
      ),
    [suggestionsObject]
  );

  const remainingSuggestions = useMemo(() => {
    const doneKeys = new Set(existingItems.map(getItemKey));
    return suggestions.filter((s) => !doneKeys.has(s.name));
  }, [suggestions, existingItems, getItemKey]);

  useEffect(() => {
    if (suggestions.length > 0 && !hasData) setShowPicker(true);
  }, [suggestions, hasData]);

  const handleAnalyze = useCallback(() => {
    submitSuggestions({
      provider,
      system: systemPrompt,
      sectionType,
      schemaKey: suggestSchemaKey,
      instruction: `Based on this BRD, identify the key ${itemNoun.plural} for this section.`,
    });
  }, [submitSuggestions, provider, systemPrompt, sectionType, suggestSchemaKey, itemNoun.plural]);

  const { submit: submitItem } = useObject({
    api: '/api/generate',
    schema: z.record(z.string(), z.unknown()),
    onFinish: ({ object, error: validationError }) => {
      if (object) {
        setGenerationError(null);
        mergedItemsRef.current = mergeItems(mergedItemsRef.current, [object], getItemKey);
        onSectionUpdate(sectionType, wrapItems(mergedItemsRef.current));
        const next = itemQueueRef.current.shift();
        if (next) {
          setQueueProgress((p) => (p ? { index: p.index + 1, total: p.total } : null));
          setRegeneratingItem(next.name);
          generateItem(next.name, next.description);
        } else {
          setQueueProgress(null);
          setRegeneratingItem(null);
          stopPhase();
        }
      } else {
        setGenerationError(GENERATION_FAILED_MESSAGE);
        onSectionError(sectionType, hasData);
        itemQueueRef.current = [];
        setQueueProgress(null);
        setRegeneratingItem(null);
        stopPhase();
      }
    },
    onError: (err) => {
      setGenerationError(GENERATION_FAILED_MESSAGE);
      onSectionError(sectionType, hasData);
      itemQueueRef.current = [];
      setQueueProgress(null);
      setRegeneratingItem(null);
      stopPhase();
    },
  });

  function buildItemInstruction(name: string, description: string, modifier?: string) {
    const base = `Generate the "${name}" ${itemNoun.singular}${description ? ` (${description})` : ''} for this section.`;
    return modifier ? `${base} Apply this preference: "${modifier}".` : base;
  }

  const generateItem = useCallback(async (name: string, description: string, modifier?: string) => {
    const instruction = buildItemInstruction(name, description, modifier);
    const groundedFindings = await runResearchIfNeeded(provider, searchProvider, instruction);
    startGeneratingPhase();
    submitItem({
      provider,
      system: systemPrompt,
      sectionType,
      schemaKey: itemSchemaKey,
      instruction,
      groundedFindings,
    });
  }, [provider, systemPrompt, sectionType, itemSchemaKey, submitItem, searchProvider, runResearchIfNeeded, startGeneratingPhase]);

  const startItemQueue = useCallback((items: SuggestedItem[]) => {
    if (!items.length) return;
    setGenerationError(null);
    setShowPicker(false);
    setCustomOpen(false);
    setCustomValue('');
    onSectionGenerating(sectionType);
    mergedItemsRef.current = existingItems;
    itemQueueRef.current = items.slice(1);
    setQueueProgress(items.length > 1 ? { index: 1, total: items.length } : null);
    setRegeneratingItem(items[0].name);
    generateItem(items[0].name, items[0].description);
  }, [existingItems, onSectionGenerating, sectionType, generateItem]);

  const handleRegenerateItem = useCallback((itemIndex: number, modifier: string) => {
    const item = existingItems[itemIndex];
    if (!item) return;
    const name = getItemKey(item);
    setGenerationError(null);
    onSectionGenerating(sectionType);
    mergedItemsRef.current = existingItems;
    setRegeneratingItem(name);
    generateItem(name, '', modifier);
  }, [existingItems, getItemKey, onSectionGenerating, sectionType, generateItem]);

  const discussSystemPrompt = useMemo(
    () =>
      `${systemPrompt}\n\nThe user has already generated this section's analysis:\n${JSON.stringify(wrapItems(existingItems))}\n\nAnswer their follow-up questions about it conversationally. Don't regenerate the full analysis - just discuss it.`,
    [systemPrompt, existingItems, wrapItems]
  );

  const {
    messages: discussMessages,
    sendMessage: sendDiscussMessage,
    isLoading: discussLoading,
    error: discussError,
    stop: stopDiscuss,
    clearMessages: clearDiscussMessages,
  } = useChatSession({
    chatId: `${sectionType}-discuss-${project.id}`,
    provider,
    systemPrompt: discussSystemPrompt,
  });

  const handleDiscussSend = useCallback((text: string) => {
    sendDiscussMessage({ text });
  }, [sendDiscussMessage]);

  const handleClearAll = useCallback(() => {
    if (!confirm(`Clear everything on this page - all generated ${itemNoun.plural} and the discussion? This cannot be undone.`)) return;
    clearDiscussMessages();
    mergedItemsRef.current = [];
    onSectionClear(sectionType);
    onFullReset();
  }, [clearDiscussMessages, onSectionClear, onFullReset, itemNoun.plural, sectionType]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && isAtBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [discussMessages]);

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

  const isBusy = Boolean(regeneratingItem) || isSuggesting;
  const pickerList = hasData ? remainingSuggestions : suggestions;
  const currentData = wrapItems(existingItems);

  return (
    <div className="flex flex-col h-full relative">
      {(hasData || discussMessages.length > 0) && (
        <div className="absolute top-3 right-4 z-10">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7 gap-1.5 text-muted-foreground"
            disabled={isBusy}
            onClick={handleClearAll}
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </Button>
        </div>
      )}

      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-4">
          {!hasData && !suggestionsObject && !isSuggesting && (
            <div className="text-center py-8 space-y-4">
              <div>
                <h2 className="text-lg font-medium">{meta.label}</h2>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">{meta.description}</p>
              </div>
              <Button size="lg" onClick={handleAnalyze} disabled={!provider} className="gap-2">
                Analyze {itemNoun.plural}
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              {!provider && (
                <p className="text-xs text-muted-foreground">Configure an AI provider in Settings first</p>
              )}
            </div>
          )}

          {isSuggesting && (
            <div className="flex items-center justify-center gap-2 text-muted-foreground py-12">
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              <span className="text-sm">Scanning the BRD for {itemNoun.plural}</span>
            </div>
          )}

          {suggestError && (
            <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2 max-w-md mx-auto">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{suggestError.message ? toReadableErrorMessage(suggestError.message) : "Couldn't analyze the BRD. Please try again."}</span>
            </div>
          )}

          {hasData && (
            <div key={JSON.stringify(currentData)} className="card-enter">
              <Renderer data={currentData} />
            </div>
          )}

          {regeneratingItem && (
            <GenerationChecklist
              phase={phase}
              elapsedSeconds={elapsedSeconds}
              lastFindings={lastFindings}
              lastResearchSeconds={lastResearchSeconds}
              researchingLabel={`Searching the web for real examples for ${regeneratingItem}`}
              generatingLabel={`Generating ${regeneratingItem}${queueProgress ? ` (${queueProgress.index} of ${queueProgress.total})` : ''}`}
            />
          )}

          {section?.outdated && !regeneratingItem && (
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm bg-amber-500/10 rounded-lg px-3 py-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>The BRD was updated since these were generated - consider regenerating.</span>
            </div>
          )}

          {generationError && !regeneratingItem && (
            <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{generationError}</span>
            </div>
          )}

          {(showPicker || (hasData && pickerList.length > 0)) && !regeneratingItem && suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm">
                {hasData
                  ? `Want another ${itemNoun.singular}?`
                  : `Based on what I see in the BRD, there could be ${suggestions.length} ${itemNoun.plural}. Which one should I generate first?`}
              </p>
              <div className="flex flex-wrap gap-2">
                {pickerList.map((s, i) => (
                  <Button
                    key={s.name}
                    variant="secondary"
                    size="sm"
                    className="text-xs h-7"
                    disabled={isBusy}
                    onClick={() => startItemQueue([s])}
                  >
                    {i + 1}. {s.name}
                  </Button>
                ))}
                {pickerList.length > 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="text-xs h-7"
                    disabled={isBusy}
                    onClick={() => startItemQueue(pickerList)}
                  >
                    All
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  className="text-xs h-7"
                  disabled={isBusy}
                  onClick={() => setCustomOpen((v) => !v)}
                >
                  Something else...
                </Button>
              </div>
              {customOpen && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                    placeholder={`Describe the ${itemNoun.singular} you want...`}
                    className="flex-1 text-sm rounded-lg border border-border bg-muted px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-ring"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customValue.trim()) {
                        startItemQueue([{ name: customValue.trim(), description: '' }]);
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    disabled={!customValue.trim() || isBusy}
                    onClick={() => startItemQueue([{ name: customValue.trim(), description: '' }])}
                  >
                    Generate
                  </Button>
                </div>
              )}
            </div>
          )}

          {hasData && !showPicker && pickerList.length === 0 && !regeneratingItem && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 gap-1.5 text-muted-foreground"
              disabled={isBusy}
              onClick={() => {
                setShowPicker(true);
                if (!suggestionsObject) handleAnalyze();
              }}
            >
              <Plus className="h-3 w-3" />
              Add another {itemNoun.singular}
            </Button>
          )}

          {hasData && existingItems.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
              {meta.quickActions.map((action) => (
                <Button
                  key={action}
                  variant="secondary"
                  size="sm"
                  className="text-xs h-7"
                  disabled={isBusy}
                  onClick={() => handleRegenerateItem(existingItems.length - 1, action)}
                >
                  {action}
                </Button>
              ))}
            </div>
          )}

          {discussMessages.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">Discussion</h3>
              <Card>
                <CardContent className="p-4 space-y-6">
                  <ChatMessages messages={discussMessages} isLoading={discussLoading} error={discussError} />
                </CardContent>
              </Card>
            </div>
          )}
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

      {(hasData || discussMessages.length > 0) && (
        <ChatComposer
          isLoading={discussLoading}
          noProvider={!provider}
          placeholder={`Ask about ${meta.label.toLowerCase()}...`}
          onSend={handleDiscussSend}
          onStop={stopDiscuss}
        />
      )}
    </div>
  );
}
