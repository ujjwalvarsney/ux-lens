'use client';

import { useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { useObject } from '@ai-sdk/react';
import { Project, SectionType } from '@/lib/types';
import { SECTION_META } from '@/lib/constants';
import { ScreenSuggestionsSchema, ScreenLayoutSchema, DummyContentSchema, type LayoutsData, type ScreenLayoutData, type DummyContentData } from '@/lib/schemas';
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
import { LayoutCard } from '@/components/renderers/LayoutCard';

interface LayoutsSectionChatProps {
  project: Project;
  onSectionUpdate: (sectionType: SectionType, data: unknown) => void;
  onSectionGenerating: (sectionType: SectionType) => void;
  onSectionError: (sectionType: SectionType, hadData: boolean) => void;
  onSectionClear: (sectionType: SectionType) => void;
  onFullReset: () => void;
  completedSections: Record<string, unknown>;
  provider: { type: string; keys: string[]; model?: string; baseUrl?: string } | null;
}

const BOTTOM_THRESHOLD_PX = 80;
const SECTION_TYPE: SectionType = 'layouts';

function mergeScreens(existing: LayoutsData | null | undefined, incoming: ScreenLayoutData[]): LayoutsData {
  const current = existing?.screens ?? [];
  const byName = new Map(current.map((s) => [s.screenName, s]));
  for (const s of incoming) byName.set(s.screenName, s);
  const order = current.map((s) => s.screenName);
  for (const s of incoming) if (!order.includes(s.screenName)) order.push(s.screenName);
  return { screens: order.map((name) => byName.get(name)!) };
}

function applyDummyContent(
  existing: LayoutsData,
  screenIndex: number,
  optionIndex: number,
  rows: DummyContentData['rows']
): LayoutsData {
  return {
    screens: existing.screens.map((screen, i) => {
      if (i !== screenIndex) return screen;
      return {
        ...screen,
        options: screen.options.map((opt, j) => (j === optionIndex ? { ...opt, rows } : opt)),
      };
    }),
  };
}

export function LayoutsSectionChat({
  project,
  onSectionUpdate,
  onSectionGenerating,
  onSectionError,
  onSectionClear,
  onFullReset,
  completedSections,
  provider,
}: LayoutsSectionChatProps) {
  const meta = SECTION_META.find((s) => s.key === SECTION_TYPE)!;
  const { value: customInstructions } = useCustomInstructions();
  const { value: searchProvider } = useSearchProvider();
  const {
    phase, elapsedSeconds, lastFindings, lastResearchSeconds,
    runResearchIfNeeded, startGeneratingPhase, stopPhase,
  } = useGenerationPhase();
  const section = project.sections[SECTION_TYPE];
  const layoutsData = (section?.data as LayoutsData) ?? null;
  const hasData = Boolean(layoutsData?.screens?.length);

  const scrollRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [dummyPendingKey, setDummyPendingKey] = useState<string | null>(null);
  const [regeneratingScreen, setRegeneratingScreen] = useState<string | null>(null);
  const [queueProgress, setQueueProgress] = useState<{ index: number; total: number } | null>(null);

  const screenQueueRef = useRef<{ name: string; description: string }[]>([]);
  const mergedDataRef = useRef<LayoutsData>(layoutsData ?? { screens: [] });
  const dummyTargetRef = useRef<{ screenIndex: number; optionIndex: number } | null>(null);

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
    schema: ScreenSuggestionsSchema,
  });

  const remainingSuggestions = useMemo(() => {
    if (!suggestionsObject?.screens) return [];
    const doneNames = new Set((layoutsData?.screens ?? []).map((s) => s.screenName));
    return suggestionsObject.screens.filter(
      (s): s is { name: string; description: string } =>
        Boolean(s?.name && s?.description) && !doneNames.has(s?.name ?? '')
    );
  }, [suggestionsObject, layoutsData]);

  useEffect(() => {
    if (suggestionsObject?.screens?.length && !hasData) setShowPicker(true);
  }, [suggestionsObject, hasData]);

  const handleAnalyzeScreens = useCallback(() => {
    submitSuggestions({
      provider,
      system: systemPrompt,
      sectionType: SECTION_TYPE,
      schemaKey: 'layouts_screen_suggestions',
      instruction: 'Based on this BRD, identify the key screens/pages this product needs.',
    });
  }, [submitSuggestions, provider, systemPrompt]);

  const {
    submit: submitScreen,
  } = useObject({
    api: '/api/generate',
    schema: ScreenLayoutSchema,
    onFinish: ({ object, error: validationError }) => {
      if (object) {
        setGenerationError(null);
        mergedDataRef.current = mergeScreens(mergedDataRef.current, [object]);
        onSectionUpdate(SECTION_TYPE, mergedDataRef.current);
        const next = screenQueueRef.current.shift();
        if (next) {
          setQueueProgress((p) => (p ? { index: p.index + 1, total: p.total } : null));
          setRegeneratingScreen(next.name);
          generateScreen(next.name, next.description);
        } else {
          setQueueProgress(null);
          setRegeneratingScreen(null);
          stopPhase();
        }
      } else {
        setGenerationError(GENERATION_FAILED_MESSAGE);
        onSectionError(SECTION_TYPE, hasData);
        screenQueueRef.current = [];
        setQueueProgress(null);
        setRegeneratingScreen(null);
        stopPhase();
      }
    },
    onError: (err) => {
      setGenerationError(GENERATION_FAILED_MESSAGE);
      onSectionError(SECTION_TYPE, hasData);
      screenQueueRef.current = [];
      setQueueProgress(null);
      setRegeneratingScreen(null);
      stopPhase();
    },
  });

  function buildScreenInstruction(name: string, description: string, modifier?: string) {
    const base = `Generate layout options for the "${name}" screen${description ? ` (${description})` : ''}.`;
    return modifier ? `${base} Apply this preference: "${modifier}".` : base;
  }

  const generateScreen = useCallback(async (name: string, description: string, modifier?: string) => {
    const instruction = buildScreenInstruction(name, description, modifier);
    const groundedFindings = await runResearchIfNeeded(provider, searchProvider, instruction);
    startGeneratingPhase();
    submitScreen({
      provider,
      system: systemPrompt,
      sectionType: SECTION_TYPE,
      schemaKey: 'layouts_single_screen',
      instruction,
      groundedFindings,
    });
  }, [provider, systemPrompt, submitScreen, searchProvider, runResearchIfNeeded, startGeneratingPhase]);

  const startScreenQueue = useCallback((screens: { name: string; description: string }[]) => {
    if (!screens.length) return;
    setGenerationError(null);
    setShowPicker(false);
    setCustomOpen(false);
    setCustomValue('');
    onSectionGenerating(SECTION_TYPE);
    mergedDataRef.current = layoutsData ?? { screens: [] };
    screenQueueRef.current = screens.slice(1);
    setQueueProgress(screens.length > 1 ? { index: 1, total: screens.length } : null);
    setRegeneratingScreen(screens[0].name);
    generateScreen(screens[0].name, screens[0].description);
  }, [layoutsData, onSectionGenerating, generateScreen]);

  const handleRegenerateScreen = useCallback((screenIndex: number, modifier: string) => {
    const screen = layoutsData?.screens?.[screenIndex];
    if (!screen) return;
    setGenerationError(null);
    onSectionGenerating(SECTION_TYPE);
    mergedDataRef.current = layoutsData ?? { screens: [] };
    setRegeneratingScreen(screen.screenName);
    generateScreen(screen.screenName, '', modifier);
  }, [layoutsData, onSectionGenerating, generateScreen]);

  const { submit: submitDummyContent } = useObject({
    api: '/api/generate',
    schema: DummyContentSchema,
    onFinish: ({ object, error: validationError }) => {
      const target = dummyTargetRef.current;
      if (object && target && layoutsData) {
        setGenerationError(null);
        const updated = applyDummyContent(layoutsData, target.screenIndex, target.optionIndex, object.rows);
        onSectionUpdate(SECTION_TYPE, updated);
      } else {
        setGenerationError(GENERATION_FAILED_MESSAGE);
        onSectionError(SECTION_TYPE, hasData);
      }
      dummyTargetRef.current = null;
      setDummyPendingKey(null);
    },
    onError: (err) => {
      setGenerationError(GENERATION_FAILED_MESSAGE);
      onSectionError(SECTION_TYPE, hasData);
      dummyTargetRef.current = null;
      setDummyPendingKey(null);
    },
  });

  const handleGenerateDummyContent = useCallback((screenIndex: number, optionIndex: number) => {
    const option = layoutsData?.screens?.[screenIndex]?.options?.[optionIndex];
    if (!option) return;
    setGenerationError(null);
    onSectionGenerating(SECTION_TYPE);
    dummyTargetRef.current = { screenIndex, optionIndex };
    setDummyPendingKey(`${screenIndex}-${optionIndex}`);
    submitDummyContent({
      provider,
      system: systemPrompt,
      sectionType: SECTION_TYPE,
      schemaKey: 'layouts_dummy_content',
      instruction: `Here is the current wireframe structure for this layout option:\n${JSON.stringify(option.rows)}\n\nKeep the exact same rows, blocks, and elements - same count, same order, same types - only replace each element's "label" with realistic, BRD-relevant sample content (real-looking names, numbers, dates, statuses, button text, etc.) instead of the generic placeholder.`,
    });
  }, [layoutsData, onSectionGenerating, provider, systemPrompt, submitDummyContent]);

  const discussSystemPrompt = useMemo(
    () =>
      `${systemPrompt}\n\nThe user has already generated these screen layouts:\n${JSON.stringify(layoutsData)}\n\nAnswer their follow-up questions about it conversationally. Don't regenerate the full analysis - just discuss it.`,
    [systemPrompt, layoutsData]
  );

  const {
    messages: discussMessages,
    sendMessage: sendDiscussMessage,
    isLoading: discussLoading,
    error: discussError,
    stop: stopDiscuss,
    clearMessages: clearDiscussMessages,
  } = useChatSession({
    chatId: `layouts-discuss-${project.id}`,
    provider,
    systemPrompt: discussSystemPrompt,
  });

  const handleDiscussSend = useCallback((text: string) => {
    sendDiscussMessage({ text });
  }, [sendDiscussMessage]);

  const handleClearAll = useCallback(() => {
    if (!confirm('Clear everything on this page - all generated layouts and the discussion? This cannot be undone.')) return;
    clearDiscussMessages();
    mergedDataRef.current = { screens: [] };
    onSectionClear(SECTION_TYPE);
    onFullReset();
  }, [clearDiscussMessages, onSectionClear, onFullReset]);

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

  const isBusy = Boolean(regeneratingScreen) || isSuggesting;
  const suggestions = suggestionsObject?.screens?.filter(
    (s): s is { name: string; description: string } => Boolean(s?.name && s?.description)
  ) ?? [];
  const pickerList = hasData ? remainingSuggestions : suggestions;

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
              <Button size="lg" onClick={handleAnalyzeScreens} disabled={!provider} className="gap-2">
                Analyze screens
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
              <span className="text-sm">Scanning the BRD for screens</span>
            </div>
          )}

          {suggestError && (
            <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2 max-w-md mx-auto">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{suggestError.message ? toReadableErrorMessage(suggestError.message) : "Couldn't analyze the BRD. Please try again."}</span>
            </div>
          )}

          {hasData && (
            <div key={JSON.stringify(layoutsData)} className="card-enter">
              <LayoutCard
                data={layoutsData}
                onGenerateDummyContent={handleGenerateDummyContent}
                dummyContentPendingKey={dummyPendingKey}
              />
            </div>
          )}

          {regeneratingScreen && (
            <GenerationChecklist
              phase={phase}
              elapsedSeconds={elapsedSeconds}
              lastFindings={lastFindings}
              lastResearchSeconds={lastResearchSeconds}
              researchingLabel={`Searching the web for real examples for ${regeneratingScreen}`}
              generatingLabel={`Generating ${regeneratingScreen}${queueProgress ? ` (${queueProgress.index} of ${queueProgress.total})` : ''}`}
            />
          )}

          {section?.outdated && !regeneratingScreen && (
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm bg-amber-500/10 rounded-lg px-3 py-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>The BRD was updated since these were generated - consider regenerating.</span>
            </div>
          )}

          {generationError && !regeneratingScreen && (
            <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{generationError}</span>
            </div>
          )}

          {(showPicker || (hasData && pickerList.length > 0)) && !regeneratingScreen && suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm">
                {hasData
                  ? 'Want another screen?'
                  : `Based on what I see in the BRD, there could be ${suggestions.length} screens. Which one should I generate first?`}
              </p>
              <div className="flex flex-wrap gap-2">
                {pickerList.map((s, i) => (
                  <Button
                    key={s.name}
                    variant="secondary"
                    size="sm"
                    className="text-xs h-7"
                    disabled={isBusy}
                    onClick={() => startScreenQueue([s])}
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
                    onClick={() => startScreenQueue(pickerList)}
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
                    placeholder="Describe the screen you want..."
                    className="flex-1 text-sm rounded-lg border border-border bg-muted px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-ring"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customValue.trim()) {
                        startScreenQueue([{ name: customValue.trim(), description: '' }]);
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    disabled={!customValue.trim() || isBusy}
                    onClick={() => startScreenQueue([{ name: customValue.trim(), description: '' }])}
                  >
                    Generate
                  </Button>
                </div>
              )}
            </div>
          )}

          {hasData && !showPicker && pickerList.length === 0 && !regeneratingScreen && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 gap-1.5 text-muted-foreground"
              disabled={isBusy}
              onClick={() => {
                setShowPicker(true);
                if (!suggestionsObject) handleAnalyzeScreens();
              }}
            >
              <Plus className="h-3 w-3" />
              Add another screen
            </Button>
          )}

          {hasData && layoutsData && (
            <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
              {meta.quickActions.map((action) => (
                <Button
                  key={action}
                  variant="secondary"
                  size="sm"
                  className="text-xs h-7"
                  disabled={isBusy}
                  onClick={() => handleRegenerateScreen(layoutsData.screens.length - 1, action)}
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
          placeholder="Ask about the layouts..."
          onSend={handleDiscussSend}
          onStop={stopDiscuss}
        />
      )}
    </div>
  );
}
