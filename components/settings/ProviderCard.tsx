'use client';

import { Fragment, useState } from 'react';
import { GripVertical, Eye, EyeOff, Trash2, Plus, Zap, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectSeparator } from '@/components/ui/select';
import { Provider, ProviderHealth } from '@/lib/types';
import { PROVIDER_MODELS, PROVIDER_MODEL_OPTIONS, PROVIDER_TAGS } from '@/lib/constants';
import { useOpenRouterModels } from '@/hooks/useOpenRouterModels';
import { cn } from '@/lib/utils';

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

  return (
    <Card className={cn(!provider.enabled && 'opacity-60')}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing">
            <GripVertical className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          </div>

          <div className={cn('h-2 w-2 rounded-full shrink-0', HEALTH_COLORS[provider.health])} />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{provider.name}</span>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">#{provider.priority}</span>
              {PROVIDER_TAGS[provider.type] && (
                <Badge
                  variant="secondary"
                  className="text-xs font-normal text-muted-foreground"
                >
                  {PROVIDER_TAGS[provider.type]}
                </Badge>
              )}
              {provider.keys.length > 0 && (
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {provider.keys.length} key{provider.keys.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          <Switch
            checked={provider.enabled}
            onCheckedChange={(checked) => onToggle(checked)}
          />

          <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? 'Collapse' : 'Expand'}
          </Button>
        </div>

        {isExpanded && (
          <div className="mt-4 space-y-3 pl-7">
            {provider.keys.map((key, i) => (
              <div key={i} className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-muted px-2 py-1 rounded-lg font-mono">
                  {showKeys ? key : `${'*'.repeat(Math.min(key.length - 4, 20))}${key.slice(-4)}`}
                </code>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowKeys(!showKeys)}>
                  {showKeys ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onRemoveKey(i)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}

            <div className="flex items-center gap-2">
                <input
                type="password"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="Paste API key"
                className="flex-1 text-sm bg-muted px-3 py-1.5 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                onKeyDown={(e) => e.key === 'Enter' && handleAddKey()}
              />
              <Button variant="outline" size="sm" onClick={handleAddKey} disabled={!newKey.trim()}>
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                Add
              </Button>
            </div>

            <div className="space-y-2">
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
