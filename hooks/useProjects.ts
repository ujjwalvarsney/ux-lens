'use client';

import { useState, useEffect, useCallback } from 'react';
import { Project, SectionType, Section } from '@/lib/types';
import * as storage from '@/lib/storage';

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setProjects(storage.getProjects());
    setIsLoaded(true);
  }, []);

  const refresh = useCallback(() => {
    setProjects(storage.getProjects());
  }, []);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener(storage.PROJECTS_UPDATED_EVENT, onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener(storage.PROJECTS_UPDATED_EVENT, onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, [refresh]);

  const create = useCallback((
    name: string,
    brdText: string,
    brdFileName?: string,
    options?: { maskedBrdText?: string; privacyMap?: Record<string, string> }
  ) => {
    const project = storage.createProject(name, brdText, brdFileName, options);
    refresh();
    return project;
  }, [refresh]);

  const remove = useCallback((id: string) => {
    storage.deleteProject(id);
    refresh();
  }, [refresh]);

  const rename = useCallback((id: string, name: string) => {
    const updated = storage.renameProject(id, name);
    if (updated) refresh();
    return updated;
  }, [refresh]);

  const updateSection = useCallback((
    projectId: string,
    sectionType: SectionType,
    updates: Partial<Section>
  ) => {
    const updated = storage.updateProjectSection(projectId, sectionType, updates);
    if (updated) refresh();
    return updated;
  }, [refresh]);

  return {
    projects,
    isLoaded,
    createProject: create,
    deleteProject: remove,
    renameProject: rename,
    updateSection,
    getProject: storage.getProject,
    refresh,
  };
}

export function useProject(projectId: string) {
  const [project, setProject] = useState<Project | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const p = storage.getProject(projectId);
    if (p) {
      storage.updateProjectLastOpened(projectId);
      setProject({ ...p, lastOpenedAt: new Date().toISOString() });
    }
    setIsLoaded(true);
  }, [projectId]);

  const updateSection = useCallback((
    sectionType: SectionType,
    updates: Partial<Section>
  ) => {
    const updated = storage.updateProjectSection(projectId, sectionType, updates);
    if (updated) setProject(updated);
    return updated;
  }, [projectId]);

  const updateBrd = useCallback((newText: string) => {
    const updated = storage.updateProjectBrd(projectId, newText);
    if (updated) setProject(updated);
    return updated;
  }, [projectId]);

  const refresh = useCallback(() => {
    setProject(storage.getProject(projectId));
  }, [projectId]);

  return {
    project,
    isLoaded,
    updateSection,
    updateBrd,
    refresh,
  };
}
