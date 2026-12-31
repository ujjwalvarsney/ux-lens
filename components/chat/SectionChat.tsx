'use client';

import { useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { useObject } from '@ai-sdk/react';
import { Project, SectionType } from '@/lib/types';
import { SECTION_META } from '@/lib/constants';
import { SECTION_SCHEMAS } from '@/lib/schemas';
import { SECTION_RENDERERS } from '@/lib/section-renderers';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2, AlertCircle, AlertTriangle, ArrowDown, RotateCcw } from 'lucide-react';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { useSearchProvider } from '@/hooks/useSearchProvider';
import { useGenerationPhase } from '@/hooks/useGenerationPhase';
import { buildDocumentContext } from '@/lib/prompts';
import { Card, CardContent } from '@/components/ui/card';
import { useChatSession } from './useChatSession';
import { ChatMessages } from './ChatMessages';
import { ChatComposer } from './ChatComposer';
import { QuickActions } from './QuickActions';
import { GenerationChecklist } from './GenerationChecklist';
import { GENERATION_FAILED_MESSAGE } from '@/lib/errors';

interface SectionChatProps {
  project: Project;
  sectionType: SectionType;
  onSectionUpdate: (sectionType: SectionType, data: unknown) => void;
  onSectionGenerating: (sectionType: SectionType) => void;
  onSectionError: (sectionType: SectionType, hadData: boolean) => void;
  onSectionClear: (sectionType: SectionType) => void;
  completedSections: Record<string, unknown>;
  provider: { type: string; keys: string[]; model?: string; baseUrl?: string } | null;
}

const BOTTOM_THRESHOLD_PX = 80;
const MAX_AUTO_RETRIES = 1;

export function SectionChat({
  project,
  sectionType,
  onSectionUpdate,
  onSectionGenerating,
  onSectionError,
  onSectionClear,
  completedSections,
  provider,
}: SectionChatProps) {
  const meta = SECTION_META.find((s) => s.key === sectionType)!;
  const { value: customInstructions } = useCustomInstructions();
  const { value: searchProvider } = useSearchProvider();
  const {
    phase, elapsedSeconds, lastFindings, lastResearchSeconds,
    runResearchIfNeeded, startGeneratingPhase, stopPhase,
  } = useGenerationPhase();
  const section = project.sections[sectionType];
  const hasData = Boolean(section?.data) && typeof section.data === 'object';
  const Renderer = SECTION_RENDERERS[sectionType];

  const scrollRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [usedActions, setUsedActions] = useState<string[]>([]);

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

  const lastRequestRef = useRef<{ instruction: string; groundedFindings: string | null } | null>(null);
  const retryCountRef = useRef(0);

  const retryOrFail = useCallback(() => {
    stopPhase();
    const last = lastRequestRef.current;
    if (last && retryCountRef.current < MAX_AUTO_RETRIES) {
      retryCountRef.current += 1;
      startGeneratingPhase();
      submit({ provider, system: systemPrompt, sectionType, ...last });
      return;
    }
    setGenerationError(GENERATION_FAILED_MESSAGE);
    onSectionError(sectionType, hasData);
  }, [stopPhase, startGeneratingPhase, provider, systemPrompt, sectionType, hasData, onSectionError]);

  const { submit, isLoading } = useObject({
    api: '/api/generate',
    schema: SECTION_SCHEMAS[sectionType],
    onFinish: ({ object }) => {
      if (object) {
        stopPhase();
        setGenerationError(null);
        onSectionUpdate(sectionType, object);
      } else {
        retryOrFail();
      }
    },
    onError: () => retryOrFail(),
  });

  const handleGenerate = useCallback(async (action?: string) => {
    setGenerationError(null);
    retryCountRef.current = 0;
    onSectionGenerating(sectionType);
    const instruction =
      action && hasData
        ? `The user previously received this ${meta.label} analysis:\n${JSON.stringify(section.data)}\n\nApply this change: "${action}". Return the full updated analysis, not just the changed part.`
        : `Generate a comprehensive ${meta.label} analysis for this BRD.`;
    const researchTopic = action && hasData
      ? `${meta.label}: ${action}`
      : `Generate a comprehensive ${meta.label} analysis for this BRD.`;
    const groundedFindings = await runResearchIfNeeded(provider, searchProvider, researchTopic);
    lastRequestRef.current = { instruction, groundedFindings };
    startGeneratingPhase();
    submit({ provider, system: systemPrompt, sectionType, instruction, groundedFindings });
  }, [onSectionGenerating, sectionType, hasData, section?.data, meta.label, submit, provider, systemPrompt, searchProvider, runResearchIfNeeded, startGeneratingPhase]);

  const discussSystemPrompt = useMemo(
    () =>
      `${systemPrompt}\n\nThe user has already generated this section's analysis:\n${JSON.stringify(section?.data)}\n\nAnswer their follow-up questions about it conversationally. Don't regenerate the full analysis - just discuss it.`,
    [systemPrompt, section?.data]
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
    handleGenerate(text);
  }, [handleGenerate]);

  const handleClear = useCallback(() => {
    if (!confirm(`Clear everything on this page - the generated ${meta.label} content and the discussion? This cannot be undone.`)) return;
    setGenerationError(null);
    setUsedActions([]);
    clearDiscussMessages();
    onSectionClear(sectionType);
  }, [meta.label, clearDiscussMessages, onSectionClear, sectionType]);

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

  const isBusy = phase !== 'idle' || isLoading;

  const quickActions = useMemo(() => {
    const unused = meta.quickActions.filter((a) => !usedActions.includes(a));
    const usedInOrder = usedActions.filter((a) => meta.quickActions.includes(a));
    return [...unused, ...usedInOrder].slice(0, 4);
  }, [meta.quickActions, usedActions]);

  useEffect(() => {
    const el = scrollRef.current;
    if (isBusy && el) {
      el.scrollTop = el.scrollHeight;
      isAtBottomRef.current = true;
    }
  }, [isBusy, phase]);

  return (
    <div className="flex flex-col h-full relative">
      {(hasData || discussMessages.length > 0) && (
        <div className="absolute top-3 right-4 z-10">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7 gap-1.5 text-muted-foreground"
            disabled={isBusy}
            onClick={handleClear}
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </Button>
        </div>
      )}

      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-4">
          {!hasData && !isBusy && (
            <div className="text-center py-8 space-y-4">
              <div>
                <h2 className="text-lg font-medium">{meta.label}</h2>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  {meta.description}
                </p>
              </div>
              <Button
                size="lg"
                onClick={() => handleGenerate()}
                disabled={!provider}
                className="gap-2"
              >
                Generate {meta.label}
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              {!provider && (
                <p className="text-xs text-muted-foreground">Configure an AI provider in Settings first</p>
              )}
              {generationError && (
                <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2 max-w-md mx-auto">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{generationError}</span>
                </div>
              )}
            </div>
          )}

          {isBusy && !hasData && (
            <div className="py-8">
              <GenerationChecklist
                phase={phase}
                elapsedSeconds={elapsedSeconds}
                lastFindings={lastFindings}
                lastResearchSeconds={lastResearchSeconds}
                generatingLabel={`Generating ${meta.label.toLowerCase()}`}
              />
            </div>
          )}

          {hasData && (
            <>
              {section.outdated && !isBusy && (
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm bg-amber-500/10 rounded-lg px-3 py-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>The BRD was updated since this was generated - consider regenerating.</span>
                </div>
              )}

              {generationError && !isBusy && (
                <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{generationError}</span>
                </div>
              )}

              <div key={JSON.stringify(section.data)} className="card-enter">
                <Renderer data={section.data} />
              </div>

              <QuickActions
                actions={isBusy ? [] : quickActions}
                onAction={(action) => {
                  setUsedActions((prev) => [...prev.filter((a) => a !== action), action]);
                  handleGenerate(action);
                }}
                disabled={isBusy}
              />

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

              {isBusy && (
                <div className="pt-8">
                  <GenerationChecklist
                    phase={phase}
                    elapsedSeconds={elapsedSeconds}
                    lastFindings={lastFindings}
                    lastResearchSeconds={lastResearchSeconds}
                    generatingLabel={`Regenerating ${meta.label.toLowerCase()}`}
                  />
                </div>
              )}
            </>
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
