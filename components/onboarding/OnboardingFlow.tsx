'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Provider, ProviderType } from '@/lib/types';
import { Onboarding3DScene } from './Onboarding3DScene';
import { ProviderSetupStep } from './ProviderSetupStep';

interface OnboardingFlowProps {
  providers: Provider[];
  connectedCount: number;
  onUpdateProvider: (id: string, updates: Partial<Provider>) => void;
  onComplete: () => void;
}

const STORY_STEPS = [
  {
    title: "Before we get started, let's set up your AI",
    subtitle:
      "Your BRDs, personas, and API keys stay in your browser. Connect an engine once and you're ready to turn specs into UX",
  },
  {
    title: 'One backup keeps your flow unbroken',
    subtitle:
      'Add at least two providers so if one hits a rate limit or goes offline, the next steps in automatically',
  },
  {
    title: 'Choose your AI providers',
    subtitle:
      'Start with a free-tier key or local Ollama, then add a second for failover',
  },
];

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function OnboardingFlow({
  providers,
  connectedCount,
  onUpdateProvider,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [selectedProvider, setSelectedProvider] = useState<ProviderType>('groq');

  const current = STORY_STEPS[step];
  const isLastStep = step === STORY_STEPS.length - 1;
  const selectedObj = selectedProvider ? providers.find((p) => p.id === selectedProvider) : undefined;
  const isSelectedConnected = Boolean(
    selectedObj?.enabled && (selectedObj.keys.length > 0 || selectedObj.type === 'ollama')
  );

  // Keyboard navigation (ArrowLeft / ArrowRight / Enter on story steps)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowRight' && !isLastStep) {
        setStep((s) => Math.min(s + 1, STORY_STEPS.length - 1));
      } else if (e.key === 'ArrowLeft' && step > 0) {
        setStep((s) => Math.max(s - 1, 0));
      } else if (e.key === 'Enter' && !isLastStep) {
        setStep((s) => Math.min(s + 1, STORY_STEPS.length - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, isLastStep]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UX Lens setup"
      className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center p-4 sm:p-6 bg-background"
    >
      {/* Blurred workspace tease behind the onboarding modal */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex opacity-60 blur-[2px] scale-[1.01]"
      >
        {/* Minimal collapsed sidebar rail silhouette */}
        <div className="hidden md:flex flex-col items-center w-16 shrink-0 border-r border-foreground/10 bg-[#101011] py-5 gap-4">
          <div className="h-5 w-5 rounded-md bg-foreground/25" />
          <div className="h-8 w-8 rounded-lg bg-foreground/15 mt-2" />
          <div className="flex-1" />
          <div className="h-6 w-6 rounded-md bg-foreground/15" />
          <div className="h-6 w-6 rounded-md bg-foreground/15" />
        </div>

        {/* Silhouette workspace canvas */}
        <div className="flex-1 flex flex-col p-8 gap-8">
          <div className="flex items-center justify-between">
            <div className="h-4 w-40 rounded bg-foreground/20" />
            <div className="flex items-center gap-2">
              <div className="h-8 w-20 rounded-lg border border-foreground/10 bg-foreground/[0.05]" />
              <div className="h-8 w-20 rounded-lg border border-foreground/10 bg-foreground/[0.05]" />
            </div>
          </div>

          <div className="flex-1 max-w-3xl w-full mx-auto flex flex-col justify-center gap-6">
            <div className="flex flex-col items-center gap-3">
              <div className="h-5 w-56 rounded bg-foreground/20" />
              <div className="h-3 w-72 rounded bg-foreground/15" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 rounded-xl border border-foreground/12 bg-foreground/[0.04]"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Soft dark scrim so the onboarding modal stays the clear focal point */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/25"
      />

      <div className="relative z-10 w-full max-w-[920px] md:h-[540px] rounded-2xl border border-foreground/15 bg-card shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-6 sm:p-10 flex flex-col">
        {/* Top bar: centered progress dots + quiet Skip button on story steps */}
        <div className="relative flex items-center justify-center h-8 shrink-0">
          <div className="flex items-center gap-2" role="tablist" aria-label="Onboarding steps">
            {STORY_STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === step}
                onClick={() => setStep(i)}
                aria-label={`Step ${i + 1}`}
                className={`h-1 rounded-full transition-colors duration-200 ${
                  i === step
                    ? 'w-6 bg-foreground'
                    : i < step
                    ? 'w-2 bg-foreground/50 hover:bg-foreground/70'
                    : 'w-2 bg-foreground/20 hover:bg-foreground/40'
                }`}
              />
            ))}
          </div>

          {!isLastStep && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep(STORY_STEPS.length - 1)}
              className="absolute right-0 h-8 px-3 text-xs"
            >
              Skip to setup
            </Button>
          )}
        </div>

        {/* Main stage */}
        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {!isLastStep ? (
              <motion.div
                key={`story-${step}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                className="flex flex-col items-center text-center"
              >
                <Onboarding3DScene step={step} connectedCount={connectedCount} />

                <div className="mt-6 space-y-2.5 max-w-md">
                  <h1 className="text-2xl font-medium text-foreground">
                    {current.title}
                  </h1>
                  <p className="text-sm text-muted-foreground leading-6">
                    {current.subtitle}
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="setup"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-10 items-center"
              >
                {/* Left: Reactive 3D Provider Keycard + concise heading */}
                <div className="flex flex-col items-center text-center gap-4">
                  <Onboarding3DScene
                    step={step}
                    selectedProvider={selectedProvider}
                    isSelectedConnected={isSelectedConnected}
                    connectedCount={connectedCount}
                    compact
                  />
                  <div className="space-y-2">
                    <h1 className="text-xl font-medium text-foreground">
                      {current.title}
                    </h1>
                    <p className="text-xs text-muted-foreground leading-5">
                      {current.subtitle}
                    </p>
                  </div>
                </div>

                {/* Right: Provider tabs + clean 3-step guide + key input */}
                <ProviderSetupStep
                  providers={providers}
                  selectedId={selectedProvider}
                  connectedCount={connectedCount}
                  onSelectProvider={setSelectedProvider}
                  onUpdateProvider={onUpdateProvider}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Shared persistent footer — Back left, primary CTA locked bottom-right on every step */}
        <div className="flex items-center justify-between gap-4 pt-6 border-t border-border shrink-0">
          <div>
            {step > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStep((s) => s - 1)}
                className="h-10 gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                Back
              </Button>
            )}
          </div>

          <div className="flex items-center gap-5">
            {isLastStep && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className={`h-2 w-2 rounded-full ${
                    connectedCount >= 2
                      ? 'bg-foreground'
                      : connectedCount === 1
                      ? 'bg-foreground/50'
                      : 'bg-muted-foreground/30'
                  }`}
                />
                <span>
                  {connectedCount === 0 && 'No provider connected yet'}
                  {connectedCount === 1 && '1 connected · add a backup'}
                  {connectedCount >= 2 && `${connectedCount} connected · failover ready`}
                </span>
              </div>
            )}

            {!isLastStep ? (
              <Button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="h-10 px-6 min-w-40 gap-2"
              >
                Continue
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            ) : (
              <Button
                type="button"
                variant={connectedCount > 0 ? 'default' : 'outline'}
                onClick={onComplete}
                disabled={connectedCount === 0}
                className="h-10 px-6 min-w-40 gap-2"
              >
                Start analyzing
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
