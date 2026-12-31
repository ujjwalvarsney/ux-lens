'use client';

import { useState, useEffect, useCallback } from 'react';
import { Provider, ProviderConfig } from '@/lib/types';
import * as storage from '@/lib/storage';

export function useProviders() {
  const [config, setConfig] = useState<ProviderConfig>({ providers: [] });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setConfig(storage.getProviderConfig());
    setIsLoaded(true);
  }, []);

  const save = useCallback((newConfig: ProviderConfig) => {
    storage.saveProviderConfig(newConfig);
    setConfig(newConfig);
  }, []);

  const updateProvider = useCallback((id: string, updates: Partial<Provider>) => {
    const newProviders = config.providers.map((p) =>
      p.id === id ? { ...p, ...updates } : p
    );
    save({ providers: newProviders });
  }, [config.providers, save]);

  const addKey = useCallback((providerId: string, key: string) => {
    const newProviders = config.providers.map((p) =>
      p.id === providerId
        ? { ...p, keys: [...p.keys, key], enabled: true }
        : p
    );
    save({ providers: newProviders });
  }, [config.providers, save]);

  const removeKey = useCallback((providerId: string, keyIndex: number) => {
    const newProviders = config.providers.map((p) => {
      if (p.id !== providerId) return p;
      const keys = p.keys.filter((_, i) => i !== keyIndex);
      return { ...p, keys, enabled: keys.length > 0 ? p.enabled : false };
    });
    save({ providers: newProviders });
  }, [config.providers, save]);

  const reorderProviders = useCallback((fromIndex: number, toIndex: number) => {
    const newProviders = [...config.providers];
    const [moved] = newProviders.splice(fromIndex, 1);
    newProviders.splice(toIndex, 0, moved);
    const reordered = newProviders.map((p, i) => ({ ...p, priority: i + 1 }));
    save({ providers: reordered });
  }, [config.providers, save]);

  const getActiveProviders = useCallback((): Provider[] => {
    return config.providers
      .filter((p) => p.enabled && (p.keys.length > 0 || p.type === 'ollama'))
      .sort((a, b) => a.priority - b.priority);
  }, [config.providers]);

  const getProviderForRuntime = useCallback(() => {
    return getActiveProviders().map((p) => ({
      type: p.type,
      keys: p.keys,
      model: p.model,
      baseUrl: p.baseUrl,
    }));
  }, [getActiveProviders]);

  return {
    providers: config.providers,
    isLoaded,
    updateProvider,
    addKey,
    removeKey,
    reorderProviders,
    getActiveProviders,
    getProviderForRuntime,
  };
}
