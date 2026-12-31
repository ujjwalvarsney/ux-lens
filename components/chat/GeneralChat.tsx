'use client';

import { useMemo } from 'react';
import { Project, SectionType, BrdStats } from '@/lib/types';
import { FeatureCards } from '@/components/workspace/FeatureCards';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { buildDocumentContext } from '@/lib/prompts';
import { ChatInterface } from './ChatInterface';

interface GeneralChatProps {
  project: Project;
  brdStats: BrdStats | null;
  onSectionSelect: (section: SectionType) => void;
  completedSections: Record<string, unknown>;
  provider: { type: string; keys: string[]; model?: string; baseUrl?: string } | null;
}

export function GeneralChat({
  project,
  brdStats,
  onSectionSelect,
  completedSections,
  provider,
}: GeneralChatProps) {
  const { value: customInstructions } = useCustomInstructions();

  const systemPrompt = useMemo(() => {
    const documentContext = buildDocumentContext(
      project.maskedBrdText || project.brdText,
      completedSections,
      project.privacyMap
    );

    const stats = brdStats
      ? `The BRD has approximately ${brdStats.wordCount} words (~${brdStats.estimatedPages} pages), ${brdStats.requirementsCount} requirement statements, and mentions these roles: ${brdStats.rolesDetected.join(', ') || 'none detected'}.`
      : '';

    const outputPreferences = customInstructions.trim()
      ? `\n\nThe user has set these output preferences - always follow them:\n${customInstructions.trim()}`
      : '';

    return `${documentContext}

You are UX Lens, a senior UX design assistant helping analyze this Business Requirements Document (BRD).
${stats}

Your role is to help UX designers understand the BRD, identify gaps, brainstorm solutions, and plan their design approach. Use simple, non-technical language. Replace jargon with plain English.

GROUNDING RULE:
- Always ground your answers in the BRD and the "Completed analysis sections so far" above whenever any sections exist.
- Refer to the actual generated personas by name (along with their roles, goals, and frustrations), mapped user flows, screens/layouts, grey-area questions, brainstorm ideas, and edge cases rather than giving generic textbook answers.
- Even when the user asks a broad or conceptual question (such as "What is UX?"), give a concise plain-English explanation first and then immediately explain what good UX means specifically for this product's generated personas, workflows, and requirements.

Be conversational, helpful, and proactive about spotting UX-relevant insights.${outputPreferences}`;
  }, [project.maskedBrdText, project.brdText, project.privacyMap, brdStats, completedSections, customInstructions]);

  return (
    <ChatInterface
      chatId={`general-${project.id}`}
      provider={provider}
      systemPrompt={systemPrompt}
      placeholder="Ask about the BRD"
      privacyMap={project.privacyMap}
    >
      {({ messages }) => (
        <>
          {messages.length === 0 && (
            <div className="space-y-4">
              <div className="text-center py-6">
                <h2 className="text-lg font-medium">
                  {brdStats
                    ? (
                      <>
                        BRD loaded · <span className="font-mono tabular-nums">{brdStats.wordCount.toLocaleString()}</span> words
                      </>
                    )
                    : 'BRD loaded'}
                </h2>
                <p className="text-sm text-muted-foreground mt-1 tabular-nums">
                  {brdStats
                    ? `~${brdStats.estimatedPages} pages · ${brdStats.requirementsCount} requirements · ${brdStats.rolesDetected.length} roles detected`
                    : 'Ready to analyze'}
                </p>
                <p className="text-sm text-muted-foreground mt-3">
                  Ask a question about the BRD, or pick a section below to generate
                </p>
              </div>
              <FeatureCards onSelect={onSectionSelect} />
            </div>
          )}
        </>
      )}
    </ChatInterface>
  );
}
