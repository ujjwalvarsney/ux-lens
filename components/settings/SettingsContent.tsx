'use client';

import { useState } from 'react';
import { Cpu, Globe, Layers, SlidersHorizontal } from 'lucide-react';
import { useProviders } from '@/hooks/useProviders';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { Textarea } from '@/components/ui/textarea';
import { ProviderLogo } from '@/components/onboarding/ProviderLogos';
import { ProviderCard } from './ProviderCard';
import { SearchProviderSettings } from './SearchProviderSettings';
import { FigmaSettings } from './FigmaSettings';
import { cn } from '@/lib/utils';

type SettingsSection = 'general' | 'providers' | 'research' | 'figma';

const SECTIONS: { key: SettingsSection; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { key: 'providers', label: 'AI providers', icon: Cpu },
  { key: 'research', label: 'Web research', icon: Globe },
  { key: 'figma', label: 'Figma', icon: Layers },
  { key: 'general', label: 'General', icon: SlidersHorizontal },
];

export function SettingsContent() {
  const { providers, updateProvider, addKey, removeKey, reorderProviders } = useProviders();
  const { value: customInstructions, setValue: setCustomInstructions } = useCustomInstructions();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [activeSection, setActiveSection] = useState<SettingsSection>('providers');

  const sorted = [...providers].sort((a, b) => a.priority - b.priority);
  const connectedCount = providers.filter(
    (p) => p.enabled && (p.keys.length > 0 || p.type === 'ollama')
  ).length;

  return (
    <div className="min-h-screen">
      <main className="max-w-4xl mx-auto px-6 py-8">
        <h1 className="font-medium text-2xl mb-6">Settings</h1>

        <div className="flex flex-col sm:flex-row gap-8">
          <nav className="sm:w-44 shrink-0 flex sm:flex-col gap-1 overflow-x-auto">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.key}
                  onClick={() => setActiveSection(section.key)}
                  className={cn(
                    'flex items-center gap-2.5 text-left h-9 px-3 rounded-lg text-sm transition-colors whitespace-nowrap',
                    activeSection === section.key
                      ? 'bg-accent text-foreground font-medium dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>{section.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0">
            {activeSection === 'general' && (
              <div>
                <h2 className="font-medium text-sm mb-1">Output preferences</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Tell the AI how to format responses across all projects
                </p>
                <Textarea
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="Keep responses concise. Prefer bullet points over long paragraphs."
                  maxRows={8}
                  className="w-full bg-muted rounded-xl px-4 py-3 min-h-24 focus-visible:bg-accent transition-colors"
                />
              </div>
            )}

            {activeSection === 'providers' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-medium text-sm mb-1">AI providers</h2>
                    <p className="text-sm text-muted-foreground">
                      Keys stay in your browser. Drag providers to reorder failover priority
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        connectedCount >= 2
                          ? 'bg-foreground'
                          : connectedCount === 1
                          ? 'bg-foreground/50'
                          : 'bg-muted-foreground/30'
                      )}
                    />
                    <span className="font-mono tabular-nums text-foreground">
                      {connectedCount} active
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {sorted.map((provider, index) => (
                    <div
                      key={provider.id}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedIndex !== null && draggedIndex !== index) {
                          reorderProviders(draggedIndex, index);
                        }
                        setDraggedIndex(null);
                      }}
                    >
                      <ProviderCard
                        provider={provider}
                        dragHandleProps={{
                          draggable: true,
                          onDragStart: (e: React.DragEvent) => {
                            e.dataTransfer.effectAllowed = 'move';
                            setDraggedIndex(index);
                          },
                          onDragEnd: () => setDraggedIndex(null),
                        }}
                        onToggle={(enabled) => updateProvider(provider.id, { enabled })}
                        onAddKey={(key) => addKey(provider.id, key)}
                        onRemoveKey={(keyIndex) => removeKey(provider.id, keyIndex)}
                        onUpdateBaseUrl={(baseUrl) => updateProvider(provider.id, { baseUrl })}
                        onUpdateModel={(model) => updateProvider(provider.id, { model })}
                        onTest={async () => {
                          try {
                            const res = await fetch('/api/chat', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                messages: [{ role: 'user', content: 'Say "OK" in one word.' }],
                                provider: {
                                  type: provider.type,
                                  keys: provider.keys,
                                  model: provider.model,
                                  baseUrl: provider.baseUrl,
                                },
                                system: 'Respond with a single word only.',
                              }),
                            });
                            if (!res.ok) {
                              const body = await res.text();
                              let errorMsg = `HTTP ${res.status}`;
                              try { errorMsg = JSON.parse(body).error || errorMsg; } catch { }
                              updateProvider(provider.id, { health: 'red', healthError: errorMsg });
                              return;
                            }
                            const text = await res.text();
                            const errorMatch = text.match(/"errorText":"([^"]+)"/);
                            if (errorMatch) {
                              updateProvider(provider.id, { health: 'red', healthError: errorMatch[1] });
                            } else {
                              updateProvider(provider.id, { health: 'green', healthError: undefined });
                            }
                          } catch {
                            updateProvider(provider.id, { health: 'red', healthError: 'Network error' });
                          }
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl border border-border bg-card text-sm text-muted-foreground">
                  <h3 className="font-medium text-foreground mb-3">Free & local options</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <li className="flex items-center gap-2.5">
                      <ProviderLogo provider="groq" className="h-4 w-4 text-foreground shrink-0" />
                      <span><span className="font-medium text-foreground">Groq</span> — Free tier, fastest inference</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <ProviderLogo provider="gemini" className="h-4 w-4 text-foreground shrink-0" />
                      <span><span className="font-medium text-foreground">Gemini</span> — 60 req/min free tier</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <ProviderLogo provider="openrouter" className="h-4 w-4 text-foreground shrink-0" />
                      <span><span className="font-medium text-foreground">OpenRouter</span> — 20+ free models</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <ProviderLogo provider="ollama" className="h-4 w-4 text-foreground shrink-0" />
                      <span><span className="font-medium text-foreground">Ollama</span> — 100% local & private</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeSection === 'research' && <SearchProviderSettings />}

            {activeSection === 'figma' && <FigmaSettings />}
          </div>
        </div>
      </main>
    </div>
  );
}
