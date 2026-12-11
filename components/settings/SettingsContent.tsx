'use client';

import { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { useProviders } from '@/hooks/useProviders';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { Textarea } from '@/components/ui/textarea';
import { ProviderCard } from './ProviderCard';
import { SearchProviderSettings } from './SearchProviderSettings';
import { FigmaSettings } from './FigmaSettings';
import { cn } from '@/lib/utils';

type SettingsSection = 'general' | 'providers' | 'research' | 'figma';

const SECTIONS: { key: SettingsSection; label: string }[] = [
  { key: 'providers', label: 'AI providers' },
  { key: 'research', label: 'Web research' },
  { key: 'figma', label: 'Figma' },
  { key: 'general', label: 'General' },
];

export function SettingsContent() {
  const { providers, updateProvider, addKey, removeKey, reorderProviders } = useProviders();
  const { value: customInstructions, setValue: setCustomInstructions } = useCustomInstructions();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [activeSection, setActiveSection] = useState<SettingsSection>('providers');

  const sorted = [...providers].sort((a, b) => a.priority - b.priority);

  return (
    <div className="min-h-screen">
      <main className="max-w-4xl mx-auto px-6 py-8">
        <h1 className="font-medium text-2xl tracking-[-0.02em] mb-6">Settings</h1>

        <div className="flex gap-8">
          <nav className="w-40 shrink-0 space-y-1">
            {SECTIONS.map((section) => (
              <button
                key={section.key}
                onClick={() => setActiveSection(section.key)}
                className={cn(
                  'w-full text-left h-8 px-3 rounded-lg text-sm transition-colors',
                  activeSection === section.key
                    ? 'bg-accent text-foreground font-medium dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                )}
              >
                {section.label}
              </button>
            ))}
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
              <div>
                <div className="mb-6">
                  <h2 className="font-medium text-sm mb-1">AI providers</h2>
                  <p className="text-sm text-muted-foreground">
                    Keys are stored locally in your browser. Providers are tried in priority order with automatic failover.
                  </p>
                </div>

                <div className="space-y-2">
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
                      {index < sorted.length - 1 && (
                        <div className="flex justify-center py-1">
                          <ArrowDown className="h-3 w-3 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-8 p-4 rounded-xl border border-border bg-card text-sm text-muted-foreground">
                  <h3 className="font-medium text-foreground mb-2">Free tier providers</h3>
                  <ul className="space-y-1.5">
                    <li><span className="font-medium text-foreground">Google Gemini</span> — 60 requests/min free tier</li>
                    <li><span className="font-medium text-foreground">Groq</span> — Free tier, fast inference</li>
                    <li><span className="font-medium text-foreground">OpenRouter</span> — 20+ free models under one key</li>
                    <li><span className="font-medium text-foreground">Ollama</span> — Unlimited, runs locally on your machine</li>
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
