'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { SectionStatus, SectionType } from './types';

export interface WorkspaceSection {
  key: SectionType;
  status: SectionStatus;
  outdated?: boolean;
}

interface WorkspaceInfo {
  projectId: string;
  projectName: string;
  activeTab: string;
  sections: WorkspaceSection[];
  setActiveTab: (tab: string) => void;
}

interface WorkspaceState {
  projectId: string | null;
  projectName: string | null;
  activeTab: string;
  sections: WorkspaceSection[];
  setActiveTab: (tab: string) => void;
  registerWorkspace: (info: WorkspaceInfo) => void;
  clearWorkspace: () => void;
}

const noop = () => {};

const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<Omit<WorkspaceInfo, 'setActiveTab'> | null>(null);
  const [setActiveTabFn, setSetActiveTabFn] = useState<() => (tab: string) => void>(() => noop);

  const registerWorkspace = useCallback((next: WorkspaceInfo) => {
    const { setActiveTab, ...rest } = next;
    setInfo(rest);
    setSetActiveTabFn(() => setActiveTab);
  }, []);

  const clearWorkspace = useCallback(() => {
    setInfo(null);
    setSetActiveTabFn(() => noop);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        projectId: info?.projectId ?? null,
        projectName: info?.projectName ?? null,
        activeTab: info?.activeTab ?? 'general',
        sections: info?.sections ?? [],
        setActiveTab: setActiveTabFn,
        registerWorkspace,
        clearWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspaceContext() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspaceContext must be used within WorkspaceProvider');
  return ctx;
}
