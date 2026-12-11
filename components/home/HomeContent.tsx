'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { BrdInput } from './BrdInput';
import { useProjects } from '@/hooks/useProjects';
import { useProviders } from '@/hooks/useProviders';

export function HomeContent() {
  const router = useRouter();
  const { createProject } = useProjects();
  const { getActiveProviders } = useProviders();

  const handleSubmit = useCallback((text: string, fileName?: string) => {
    const name = fileName
      ? fileName.replace(/\.(pdf|docx|txt|md)$/i, '')
      : text.slice(0, 50).replace(/\s+/g, ' ').trim() + '...';

    const project = createProject(name, text, fileName);
    router.push(`/project/${project.id}`);
  }, [createProject, router]);

  const activeProviders = getActiveProviders();
  const hasProviders = activeProviders.length > 0;

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-3xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-foreground">
            Analyze a BRD into UX deliverables
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Extract summaries, stakeholder questions, personas, user flows, and wireframes locally
          </p>
        </div>

        {!hasProviders && (
          <div className="max-w-3xl mx-auto mb-6 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-center">
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Configure an AI provider to begin{' '}
              <button
                className="underline underline-offset-4 font-medium hover:text-foreground transition-colors"
                onClick={() => router.push('/settings')}
              >
                Open settings
              </button>
            </p>
          </div>
        )}

        <BrdInput onSubmit={handleSubmit} />
      </div>
    </div>
  );
}
