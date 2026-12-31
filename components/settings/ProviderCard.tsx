'use client';

import { Fragment, useState } from 'react';
import { GripVertical, Eye, EyeOff, Trash2, Plus, Zap, Loader2, ChevronDown, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectSeparator } from '@/components/ui/select';
import { ProviderLogo } from '@/components/onboarding/ProviderLogos';
import { Provider, ProviderHealth, ProviderType } from '@/lib/types';
import { PROVIDER_MODELS, PROVIDER_MODEL_OPTIONS, PROVIDER_TAGS } from '@/lib/constants';
import { useOpenRouterModels } from '@/hooks/useOpenRouterModels';
import { cn } from '@/lib/utils';

const CONSOLE_LINKS: Record<ProviderType, { url: string; label: string }> = {
  groq: { url: 'https://console.groq.com/keys', label: 'Get key' },
  gemini: { url: 'https://aistudio.google.com/apikey', label: 'Get key' },
  openrouter: { url: 'https://openrouter.ai/keys', label: 'Get key' },
  ollama: { url: 'https://ollama.com/download', label: 'Download' },
  openai: { url: 'https://platform.openai.com/api-keys', label: 'Get key' },
  anthropic: { url: 'https://console.anthropic.com/settings/keys', label: 'Get key' },
};

interface ProviderCardProps {
  provider: Provider;
  onToggle: (enabled: boolean) => void;
  onAddKey: (key: string) => void;
  onRemoveKey: (index: number) => void;
  onUpdateBaseUrl?: (url: string) => void;
  onUpdateModel?: (model: string) => void;
  onTest: () => Promise<void>;
  dragHandleProps?: Record<string, unknown>;
}

const HEALTH_COLORS: Record<ProviderHealth, string> = {
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
  unknown: 'bg-muted-foreground/40',
};

const DEFAULT_TAG_TEXT_COLOR = 'text-muted-foreground';

export function ProviderCard({
  provider,
  onToggle,
  onAddKey,
  onRemoveKey,
  onUpdateBaseUrl,
  onUpdateModel,
  onTest,
  dragHandleProps,
}: ProviderCardProps) {
  const [newKey, setNewKey] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const { models: liveOpenRouterModels, isLoading: isLoadingOpenRouterModels } = useOpenRouterModels(
    provider.type === 'openrouter' && isExpanded
  );

  const handleAddKey = () => {
    if (newKey.trim()) {
      onAddKey(newKey.trim());
      setNewKey('');
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    try {
      await onTest();
    } finally {
      setIsTesting(false);
    }
  };

  const consoleLink = CONSOLE_LINKS[provider.type];

  return (
    <Card className={cn('transition-colors', !provider.enabled && 'opacity-70')}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div
            {...dragHandleProps}
            className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-foreground transition-colors"
            title="Drag to reorder priority"
          >
            <GripVertical className="h-4 w-4" strokeWidth={1.5} />
          </div>

          <div className="relative h-9 w-9 rounded-lg border border-border bg-background flex items-center justify-center shrink-0 text-foreground">
            <ProviderLogo provider={provider.type} className="h-4 w-4" />
            <span
              className={cn(
                'absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-card',
                HEALTH_COLORS[provider.health]
              )}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium truncate">{provider.name}</span>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                #{provider.priority}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
              {PROVIDER_TAGS[provider.type] && (
                <span>{PROVIDER_TAGS[provider.type]}</span>
              )}
              {provider.keys.length > 0 && (
                <>
                  <span className="text-muted-foreground/40">·</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {provider.keys.length} key{provider.keys.length > 1 ? 's' : ''}
                  </span>
                </>
              )}
            </div>
          </div>

          <Switch
            checked={provider.enabled}
            onCheckedChange={(checked) => onToggle(checked)}
          />

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-label={isExpanded ? 'Collapse provider' : 'Expand provider'}
          >
            <ChevronDown
              className={cn('h-4 w-4 transition-transform duration-200', isExpanded && 'rotate-180')}
              strokeWidth={1.5}
            />
          </Button>
        </div>

        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-border space-y-4">
            {provider.keys.map((key, i) => (
              <div key={i} className="flex items-center gap-2">
                <code className="flex-1 h-9 flex items-center text-xs bg-background border border-border px-3 rounded-lg font-mono">
                  {showKeys ? key : `${'•'.repeat(Math.min(key.length - 4, 20))}${key.slice(-4)}`}
                </code>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" onClick={() => setShowKeys(!showKeys)}>
                  {showKeys ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
                </Button>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => onRemoveKey(i)}>
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>
            ))}

            {provider.type !== 'ollama' && (
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="Paste API key"
                  className="flex-1 h-9 text-xs font-mono bg-background px-3 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddKey()}
                />
                <Button variant="outline" size="sm" className="h-9 px-3 gap-1.5" onClick={handleAddKey} disabled={!newKey.trim()}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Add
                </Button>
                <a
                  href={consoleLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border bg-background hover:bg-accent text-xs font-medium text-foreground transition-colors"
                >
                  <span>{consoleLink.label}</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground w-16 shrink-0">Model</label>
                {(() => {
                  const baseOptions = PROVIDER_MODEL_OPTIONS[provider.type] || [];
                  const modelOptions = provider.type === 'openrouter'
                    ? [
                        ...baseOptions.slice(0, 1),
                        ...liveOpenRouterModels.filter((m) => !baseOptions.some((b) => b.id === m.id)),
                        ...baseOptions.slice(1),
                      ]
                    : baseOptions;
                  const currentValue = provider.model || PROVIDER_MODELS[provider.type] || '';
                  const selected = modelOptions.find((opt) => opt.id === currentValue);
                  return (
                    <Select
                      value={currentValue}
                      onValueChange={(value) => onUpdateModel?.(value)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue>{selected?.label}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {modelOptions.map((opt, index) => (
                          <Fragment key={opt.id}>
                            {index > 0 && <SelectSeparator />}
                            <SelectItem value={opt.id} className="py-1.5">
                              <span className="flex flex-col gap-0.5">
                                <span>{opt.label}</span>
                                {opt.tags && opt.tags.length > 0 && (
                                  <span className="flex items-center gap-1.5 text-[11px]">
                                    {opt.tags.map((tag, i) => (
                                      <span key={tag} className="flex items-center gap-1.5">
                                        {i > 0 && <span className="text-muted-foreground/40">·</span>}
                                        <span className={DEFAULT_TAG_TEXT_COLOR}>
                                          {tag}
                                        </span>
                                      </span>
                                    ))}
                                  </span>
                                )}
                              </span>
                            </SelectItem>
                          </Fragment>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                })()}
              </div>
              {provider.type === 'openrouter' && isLoadingOpenRouterModels && (
                <p className="text-xs text-muted-foreground pl-[72px]">Loading free models</p>
              )}
              {provider.type === 'ollama' && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-muted-foreground w-16">Base URL</label>
                  <input
                    type="text"
                    value={provider.baseUrl || ''}
                    onChange={(e) => onUpdateBaseUrl?.(e.target.value)}
                    placeholder="http://localhost:11434/v1"
                    className="flex-1 text-sm bg-muted px-3 py-1.5 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              )}
            </div>

            {(provider.keys.length > 0 || provider.type === 'ollama') && (
              <div className="space-y-2">
                <Button variant="outline" size="sm" onClick={handleTest} disabled={isTesting}>
                  {isTesting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                      Testing
                    </>
                  ) : (
                    <>
                      <Zap className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Test connection
                    </>
                  )}
                </Button>
                {provider.health === 'red' && provider.healthError && (
                  <p className="text-xs text-destructive">{provider.healthError}</p>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
