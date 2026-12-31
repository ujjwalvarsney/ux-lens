'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ExportDialog } from '@/components/export/ExportDialog';
import { GeneralChat } from '@/components/chat/GeneralChat';
import { unmaskValue } from '@/lib/privacy-vault';

const SectionLoadingFallback = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-2 text-muted-foreground">
    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
    <span className="text-xs">Opening section</span>
  </div>
);

const BrdViewerDialog = dynamic(() =>
  import('./BrdViewerDialog').then((m) => m.BrdViewerDialog)
);
const SectionChat = dynamic(
  () => import('@/components/chat/SectionChat').then((m) => m.SectionChat),
  { loading: SectionLoadingFallback }
);
const LayoutsSectionChat = dynamic(
  () => import('@/components/chat/LayoutsSectionChat').then((m) => m.LayoutsSectionChat),
  { loading: SectionLoadingFallback }
);
const PickerSectionChat = dynamic(
  () => import('@/components/chat/PickerSectionChat').then((m) => m.PickerSectionChat),
  { loading: SectionLoadingFallback }
);
import { useProject } from '@/hooks/useProjects';
import { useProviders } from '@/hooks/useProviders';
import { useWorkspaceContext } from '@/lib/workspace-context';
import { SectionType } from '@/lib/types';
import { SECTION_META } from '@/lib/constants';
import { getBrdStats } from '@/lib/parsers';
import type { PersonasData, EdgeCasesData, UserFlowsData } from '@/lib/schemas';

interface PickerSectionConfig {
  itemNoun: { singular: string; plural: string };
  suggestSchemaKey: string;
  itemSchemaKey: string;
  getItemKey: (item: unknown) => string;
  getExistingItems: (data: unknown) => unknown[];
  wrapItems: (items: unknown[]) => unknown;
}

function withSources(items: unknown[]) {
  return items.flatMap((item) => (item as { sources?: unknown[] }).sources ?? []);
}

const PICKER_SECTIONS: Partial<Record<SectionType, PickerSectionConfig>> = {
  personas: {
    itemNoun: { singular: 'persona', plural: 'personas' },
    suggestSchemaKey: 'personas_suggestions',
    itemSchemaKey: 'personas_single',
    getItemKey: (item) => (item as { name: string }).name,
    getExistingItems: (data) => (data as PersonasData)?.personas ?? [],
    wrapItems: (items) => ({ personas: items, sources: withSources(items) }),
  },
  edge_cases: {
    itemNoun: { singular: 'category', plural: 'categories' },
    suggestSchemaKey: 'edge_cases_suggestions',
    itemSchemaKey: 'edge_cases_single',
    getItemKey: (item) => (item as { name: string }).name,
    getExistingItems: (data) => (data as EdgeCasesData)?.categories ?? [],
    wrapItems: (items) => ({ categories: items, sources: withSources(items) }),
  },
  user_flows: {
    itemNoun: { singular: 'flow', plural: 'flows' },
    suggestSchemaKey: 'user_flows_suggestions',
    itemSchemaKey: 'user_flows_single',
    getItemKey: (item) => (item as { name: string }).name,
    getExistingItems: (data) => (data as UserFlowsData)?.flows ?? [],
    wrapItems: (items) => ({ flows: items, sources: withSources(items) }),
  },
};

interface WorkspaceLayoutProps {
  projectId: string;
}

export function WorkspaceLayout({ projectId }: WorkspaceLayoutProps) {
  const { project, isLoaded, updateSection, updateBrd } = useProject(projectId);
  const [brdViewerOpen, setBrdViewerOpen] = useState(false);
  const { getProviderForRuntime, getActiveProviders } = useProviders();
  const [activeTab, setActiveTab] = useState('general');
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() => new Set(['general']));
  const [layoutsResetKey, setLayoutsResetKey] = useState(0);
  const [pickerResetKeys, setPickerResetKeys] = useState<Partial<Record<SectionType, number>>>({});
  const router = useRouter();
  const { registerWorkspace, clearWorkspace } = useWorkspaceContext();

  const providerConfig = useMemo(() => {
    const providers = getProviderForRuntime();
    return providers.length > 0 ? providers[0] : null;
  }, [getProviderForRuntime]);

  const hasProviders = getActiveProviders().length > 0;

  const brdStats = useMemo(() => {
    if (!project) return null;
    return getBrdStats(project.brdText);
  }, [project]);

  const completedSections = useMemo(() => {
    if (!project) return {};
    const result: Record<string, unknown> = {};
    for (const [key, section] of Object.entries(project.sections)) {
      if (section.status === 'done' && section.data) {
        result[key] = section.data;
      }
    }
    return result;
  }, [project]);

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  useEffect(() => {
    if (!project) return;
    registerWorkspace({
      projectId: project.id,
      projectName: project.name,
      activeTab,
      sections: SECTION_META.map((meta) => ({
        key: meta.key,
        status: project.sections[meta.key]?.status ?? 'not_started',
        outdated: project.sections[meta.key]?.outdated ?? false,
      })),
      setActiveTab,
    });
  }, [project, activeTab, registerWorkspace]);

  useEffect(() => () => clearWorkspace(), [clearWorkspace]);

  const handleSectionSelect = useCallback((section: SectionType) => {
    setActiveTab(section);
  }, []);

  const handleSectionUpdate = useCallback((
    sectionType: SectionType,
    data: unknown
  ) => {
    const restored = unmaskValue(data, project?.privacyMap);
    updateSection(sectionType, { status: 'done', data: restored, outdated: false });
  }, [updateSection, project?.privacyMap]);

  const handleSectionGenerating = useCallback((sectionType: SectionType) => {
    updateSection(sectionType, { status: 'generating' });
  }, [updateSection]);

  const handleSectionError = useCallback((sectionType: SectionType, hadData: boolean) => {
    updateSection(sectionType, { status: hadData ? 'done' : 'not_started' });
  }, [updateSection]);

  const handleSectionClear = useCallback((sectionType: SectionType) => {
    updateSection(sectionType, { status: 'not_started', data: null, outdated: false });
  }, [updateSection]);

  const handleLayoutsFullReset = useCallback(() => {
    setLayoutsResetKey((k) => k + 1);
  }, []);

  const handlePickerFullReset = useCallback((sectionType: SectionType) => {
    setPickerResetKeys((prev) => ({ ...prev, [sectionType]: (prev[sectionType] ?? 0) + 1 }));
  }, []);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm text-muted-foreground">Loading project</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Project not found</p>
        <Button variant="outline" onClick={() => router.push('/')}>
          Go Home
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="px-4 h-12 flex items-center justify-between shrink-0">
        <span className="text-sm font-medium truncate max-w-[200px] sm:max-w-[400px]">
          {project.name}
        </span>
        <div className="flex items-center gap-2">
          {!hasProviders && (
            <span className="text-xs text-amber-600 dark:text-amber-400">No AI provider configured</span>
          )}
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setBrdViewerOpen(true)}>
            <FileText className="h-3.5 w-3.5" />
            View BRD
          </Button>
          <ExportDialog project={project} />
        </div>
      </div>

      {brdViewerOpen && (
        <BrdViewerDialog
          project={project}
          open={brdViewerOpen}
          onOpenChange={setBrdViewerOpen}
          onUpdateBrd={updateBrd}
        />
      )}

      <div className="flex-1 flex flex-col overflow-hidden relative">
        {visitedTabs.has('general') && (
          <div className={activeTab === 'general' ? 'absolute inset-0 flex flex-col' : 'hidden'}>
            <GeneralChat
              project={project}
              brdStats={brdStats}
              onSectionSelect={handleSectionSelect}
              completedSections={completedSections}
              provider={providerConfig}
            />
          </div>
        )}
        {SECTION_META.map((meta) => {
          if (!visitedTabs.has(meta.key)) return null;
          const pickerConfig = PICKER_SECTIONS[meta.key];
          return (
            <div
              key={meta.key}
              className={activeTab === meta.key ? 'absolute inset-0 flex flex-col' : 'hidden'}
            >
                {meta.key === 'layouts' ? (
                  <LayoutsSectionChat
                    key={layoutsResetKey}
                    project={project}
                    onSectionUpdate={handleSectionUpdate}
                    onSectionGenerating={handleSectionGenerating}
                    onSectionError={handleSectionError}
                    onSectionClear={handleSectionClear}
                    onFullReset={handleLayoutsFullReset}
                    completedSections={completedSections}
                    provider={providerConfig}
                  />
                ) : pickerConfig ? (
                  <PickerSectionChat
                    key={pickerResetKeys[meta.key] ?? 0}
                    project={project}
                    sectionType={meta.key}
                    itemNoun={pickerConfig.itemNoun}
                    suggestSchemaKey={pickerConfig.suggestSchemaKey}
                    itemSchemaKey={pickerConfig.itemSchemaKey}
                    getItemKey={pickerConfig.getItemKey}
                    getExistingItems={pickerConfig.getExistingItems}
                    wrapItems={pickerConfig.wrapItems}
                    onSectionUpdate={handleSectionUpdate}
                    onSectionGenerating={handleSectionGenerating}
                    onSectionError={handleSectionError}
                    onSectionClear={handleSectionClear}
                    onFullReset={() => handlePickerFullReset(meta.key)}
                    completedSections={completedSections}
                    provider={providerConfig}
                  />
                ) : (
                  <SectionChat
                    project={project}
                    sectionType={meta.key}
                    onSectionUpdate={handleSectionUpdate}
                    onSectionGenerating={handleSectionGenerating}
                    onSectionError={handleSectionError}
                    onSectionClear={handleSectionClear}
                    completedSections={completedSections}
                    provider={providerConfig}
                  />
                )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
