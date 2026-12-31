'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrdInput } from './BrdInput';
import { PrivacyCheckDialog } from './PrivacyCheckDialog';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import { useProjects } from '@/hooks/useProjects';
import { useProviders } from '@/hooks/useProviders';

export function HomeContent() {
  const router = useRouter();
  const { createProject } = useProjects();
  const { providers, isLoaded, updateProvider, getActiveProviders } = useProviders();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [pendingBrd, setPendingBrd] = useState<{ text: string; fileName?: string } | null>(null);

  const activeProviders = getActiveProviders();
  const hasProviders = activeProviders.length > 0;

  useEffect(() => {
    if (isLoaded && !hasProviders) {
      setShowOnboarding(true);
    }
  }, [isLoaded, hasProviders]);

  const handleSubmit = useCallback((text: string, fileName?: string) => {
    setPendingBrd({ text, fileName });
  }, []);

  const handlePrivacyConfirm = useCallback(
    (privacy: { maskedBrdText?: string; privacyMap?: Record<string, string> }) => {
      if (!pendingBrd) return;
      setIsOpening(true);
      const { text, fileName } = pendingBrd;
      const name = fileName
        ? fileName.replace(/\.(pdf|docx|txt|md)$/i, '')
        : text.slice(0, 50).replace(/\s+/g, ' ').trim() + '...';

      const project = createProject(name, text, fileName, privacy);
      setPendingBrd(null);
      router.push(`/project/${project.id}`);
    },
    [pendingBrd, createProject, router]
  );

  if (!isLoaded) {
    return <div className="min-h-screen" />;
  }

  if (!hasProviders || showOnboarding) {
    return (
      <OnboardingFlow
        providers={providers}
        connectedCount={activeProviders.length}
        onUpdateProvider={updateProvider}
        onComplete={() => setShowOnboarding(false)}
      />
    );
  }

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

        <BrdInput onSubmit={handleSubmit} isSubmitting={isOpening} />
      </div>

      {pendingBrd && (
        <PrivacyCheckDialog
          open={Boolean(pendingBrd)}
          brdText={pendingBrd.text}
          fileName={pendingBrd.fileName}
          onCancel={() => setPendingBrd(null)}
          onConfirm={handlePrivacyConfirm}
        />
      )}
    </div>
  );
}
