'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronDown, ExternalLink, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Provider, ProviderType } from '@/lib/types';
import { PROVIDER_MODELS } from '@/lib/constants';
import { ProviderLogo } from './ProviderLogos';
import { cn } from '@/lib/utils';

interface ProviderGuide {
  id: ProviderType;
  label: string;
  tier: string;
  group: 'free' | 'paid';
  instruction: string;
  consoleUrl: string;
  consoleLabel: string;
  placeholder: string;
}

const PROVIDER_GUIDES: ProviderGuide[] = [
  {
    id: 'groq',
    label: 'Groq',
    tier: 'Fast',
    group: 'free',
    instruction: 'Sign in to Groq Console, click Create API Key, then paste it below',
    consoleUrl: 'https://console.groq.com/keys',
    consoleLabel: 'Get key',
    placeholder: 'gsk_...',
  },
  {
    id: 'gemini',
    label: 'Gemini',
    tier: 'Free',
    group: 'free',
    instruction: 'Sign in to Google AI Studio, click Create API key, then paste it below',
    consoleUrl: 'https://aistudio.google.com/apikey',
    consoleLabel: 'Get key',
    placeholder: 'AIza...',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    tier: 'Free',
    group: 'free',
    instruction: 'Open Keys in OpenRouter, create a secret key, then paste it below',
    consoleUrl: 'https://openrouter.ai/keys',
    consoleLabel: 'Get key',
    placeholder: 'sk-or-v1-...',
  },
  {
    id: 'ollama',
    label: 'Ollama',
    tier: 'Local',
    group: 'free',
    instruction: 'Install and start Ollama, pull a model (e.g. llama3.1), then connect below',
    consoleUrl: 'https://ollama.com/download',
    consoleLabel: 'Download',
    placeholder: 'http://localhost:11434/v1',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    tier: 'Paid',
    group: 'paid',
    instruction: 'Open API keys in OpenAI Platform, create a secret key, then paste it below',
    consoleUrl: 'https://platform.openai.com/api-keys',
    consoleLabel: 'Get key',
    placeholder: 'sk-...',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    tier: 'Paid',
    group: 'paid',
    instruction: 'Open API Keys in Anthropic Console, create a key, then paste it below',
    consoleUrl: 'https://console.anthropic.com/settings/keys',
    consoleLabel: 'Get key',
    placeholder: 'sk-ant-...',
  },
];

interface ProviderSetupStepProps {
  providers: Provider[];
  selectedId: ProviderType | null;
  connectedCount: number;
  onSelectProvider: (id: ProviderType) => void;
  onUpdateProvider: (id: string, updates: Partial<Provider>) => void;
}

export function ProviderSetupStep({
  providers,
  selectedId,
  connectedCount,
  onSelectProvider,
  onUpdateProvider,
}: ProviderSetupStepProps) {
  const [showPaid, setShowPaid] = useState(false);
  const [showExtraKeyInput, setShowExtraKeyInput] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434/v1');
  const [ollamaModel, setOllamaModel] = useState('llama3.1');
  const [isTesting, setIsTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const freeGuides = PROVIDER_GUIDES.filter((g) => g.group === 'free');
  const paidGuides = PROVIDER_GUIDES.filter((g) => g.group === 'paid');
  const guide = selectedId ? PROVIDER_GUIDES.find((g) => g.id === selectedId) ?? null : null;
  const providerObj = selectedId ? providers.find((p) => p.id === selectedId) : undefined;
  const isConnected = Boolean(
    providerObj?.enabled && (providerObj.keys.length > 0 || providerObj.type === 'ollama')
  );

  const handleSelect = (id: ProviderType) => {
    onSelectProvider(id);
    setKeyInput('');
    setShowExtraKeyInput(false);
    setError(null);
  };

  const handleConnect = async (skipTest = false) => {
    if (!selectedId) return;
    setError(null);
    const isOllama = selectedId === 'ollama';
    const trimmedKey = keyInput.trim();
    if (!isOllama && !trimmedKey) return;

    const existingKeys = providerObj?.keys ?? [];
    const nextKeys = isOllama ? existingKeys : [...existingKeys, trimmedKey];

    if (skipTest) {
      onUpdateProvider(selectedId, {
        ...(isOllama ? { baseUrl: ollamaUrl.trim(), model: ollamaModel.trim() } : { keys: nextKeys }),
        enabled: true,
        health: 'unknown',
        healthError: undefined,
      });
      setKeyInput('');
      setShowExtraKeyInput(false);
      return;
    }

    setIsTesting(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Say "OK" in one word.' }],
          provider: {
            type: selectedId,
            keys: isOllama ? [] : [trimmedKey],
            model: isOllama ? ollamaModel.trim() : (providerObj?.model || PROVIDER_MODELS[selectedId]),
            baseUrl: isOllama ? ollamaUrl.trim() : providerObj?.baseUrl,
          },
          system: 'Respond with a single word only.',
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        let msg = `Connection failed (HTTP ${res.status})`;
        try {
          msg = JSON.parse(body).error || msg;
        } catch {}
        setError(msg);
        return;
      }

      const text = await res.text();
      const errorMatch = text.match(/"errorText":"([^"]+)"/);
      if (errorMatch) {
        setError(errorMatch[1]);
        return;
      }

      onUpdateProvider(selectedId, {
        ...(isOllama ? { baseUrl: ollamaUrl.trim(), model: ollamaModel.trim() } : { keys: nextKeys }),
        enabled: true,
        health: 'green',
        healthError: undefined,
      });
      setKeyInput('');
      setShowExtraKeyInput(false);
    } catch {
      setError('Network error while testing connection');
    } finally {
      setIsTesting(false);
    }
  };

  const renderTile = (g: ProviderGuide) => {
    const p = providers.find((item) => item.id === g.id);
    const connected = Boolean(p?.enabled && (p.keys.length > 0 || p.type === 'ollama'));
    const active = selectedId === g.id;

    return (
      <button
        key={g.id}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => handleSelect(g.id)}
        className={cn(
          'flex items-center justify-between gap-1.5 h-10 px-2.5 rounded-lg text-xs transition-colors border',
          active
            ? 'bg-accent text-foreground border-foreground/35 font-medium dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
            : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/20'
        )}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <ProviderLogo provider={g.id} className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{g.label}</span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {connected ? (
            <Check className="h-3.5 w-3.5 text-foreground" strokeWidth={2} />
          ) : (
            <span className="font-mono text-[10px] text-muted-foreground/75">{g.tier}</span>
          )}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-6 text-left">
      {/* Free & Local — visible upfront in recommended order (Groq -> Gemini -> OpenRouter -> Ollama) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Free & local</span>
          <button
            type="button"
            onClick={() => setShowPaid((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>{showPaid ? 'Hide paid' : 'Have a paid key?'}</span>
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform duration-200', showPaid && 'rotate-180')}
              strokeWidth={1.5}
            />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="tablist" aria-label="Free and local AI providers">
          {freeGuides.map(renderTile)}
        </div>

        {/* Paid providers tucked cleanly behind progressive disclosure */}
        <AnimatePresence initial={false}>
          {showPaid && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-2 gap-2 pt-2" role="tablist" aria-label="Paid AI providers">
                {paidGuides.map(renderTile)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Setup form open by default with generous breathing room */}
      <div className="pt-6 border-t border-border min-h-[120px] flex flex-col justify-center">
        {!guide ? (
          <p className="text-xs text-muted-foreground">
            Choose any provider above to see setup instructions and paste your key
          </p>
        ) : (
          <AnimatePresence mode="wait">
            {isConnected && !showExtraKeyInput ? (
              <motion.div
                key={`connected-${guide.id}`}
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.06 }}
                    className="h-8 w-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-400"
                  >
                    <Check className="h-4 w-4" strokeWidth={2.2} />
                  </motion.div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {guide.label} connected
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground truncate">
                        {guide.id === 'ollama'
                          ? `${providerObj?.model || ollamaModel}`
                          : providerObj?.keys?.length
                          ? `••••${providerObj.keys[providerObj.keys.length - 1].slice(-4)}`
                          : ''}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {connectedCount >= 2
                        ? 'Automatic failover is ready — click Start analyzing when ready'
                        : 'Pick a 2nd provider above to enable automatic failover'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowExtraKeyInput(true)}
                  className="shrink-0 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                >
                  {guide.id === 'ollama' ? 'Edit' : 'Add key'}
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={`form-${guide.id}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground leading-5">
                    <span className="font-medium text-foreground">{guide.label}:</span>{' '}
                    {guide.instruction}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    {isConnected && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowExtraKeyInput(false);
                          setKeyInput('');
                          setError(null);
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                    <a
                      href={guide.consoleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background hover:bg-accent text-xs font-medium text-foreground transition-colors"
                    >
                      <span>{guide.consoleLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </a>
                  </div>
                </div>

                {guide.id === 'ollama' ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={ollamaUrl}
                      onChange={(e) => setOllamaUrl(e.target.value)}
                      placeholder="http://localhost:11434/v1"
                      className="flex-1 h-10 text-xs font-mono bg-background px-3 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <input
                      type="text"
                      value={ollamaModel}
                      onChange={(e) => setOllamaModel(e.target.value)}
                      placeholder="llama3.1"
                      className="w-full sm:w-28 h-10 text-xs font-mono bg-background px-3 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <Button
                      size="sm"
                      variant={connectedCount === 0 ? 'default' : 'outline'}
                      onClick={() => handleConnect(false)}
                      disabled={isTesting || !ollamaUrl.trim()}
                      className="h-10 px-4 shrink-0 gap-1.5"
                    >
                      {isTesting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      )}
                      Connect
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      value={keyInput}
                      onChange={(e) => {
                        setKeyInput(e.target.value);
                        setError(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && keyInput.trim() && handleConnect(false)}
                      placeholder={isConnected ? 'Add a backup key' : `Paste ${guide.label} key (${guide.placeholder})`}
                      className="flex-1 h-10 text-xs font-mono bg-background px-3 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <Button
                      size="sm"
                      variant={connectedCount === 0 ? 'default' : 'outline'}
                      onClick={() => handleConnect(false)}
                      disabled={isTesting || !keyInput.trim()}
                      className="h-10 px-4 gap-1.5 shrink-0"
                    >
                      {isTesting ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                          Testing
                        </>
                      ) : (
                        <>
                          Test & connect
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {error && (
                  <div className="flex items-center justify-between gap-2 text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                    <span>{error}</span>
                    <button
                      type="button"
                      onClick={() => handleConnect(true)}
                      className="underline underline-offset-2 text-foreground shrink-0"
                    >
                      Save anyway
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
